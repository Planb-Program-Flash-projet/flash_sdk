<?php
/**
 * Flash Payment Gateway — Intégration WooCommerce
 *
 * Classe principale qui définit la méthode de paiement Flash
 * dans WooCommerce (admin + checkout frontend)
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class Flash_WC_Gateway extends WC_Payment_Gateway {

    public function __construct() {
        $this->id                 = 'flash_payment';
        $this->icon               = FLASH_WC_PLUGIN_URL . 'assets/icon.svg';
        $this->has_fields         = true;
        $this->method_title       = 'Flash — Bitcoin Lightning';
        $this->method_description = 'Acceptez les paiements via Mobile Money (MTN, Moov, Celtiis) convertis en Bitcoin Lightning.';
        $this->supports           = [
            'products',
            'refunds',
        ];

        // Charger les paramètres
        $this->init_form_fields();
        $this->init_settings();

        // Mapping des paramètres
        $this->title        = $this->get_option( 'title' );
        $this->description  = $this->get_option( 'description' );
        $this->enabled      = $this->get_option( 'enabled' );
        $this->merchant_id  = $this->get_option( 'merchant_id' );
        $this->api_key      = $this->get_option( 'api_key' );
        $this->operator     = $this->get_option( 'operator', 'mtn' );
        $this->mock_mode    = $this->get_option( 'mock_mode', 'no' );

        // Sauvegarder les paramètres admin
        add_action(
            'woocommerce_update_options_payment_gateways_' . $this->id,
            [ $this, 'process_admin_options' ]
        );
    }

    /**
     * Champs de configuration dans WooCommerce > Paramètres > Paiements
     */
    public function init_form_fields() {
        $this->form_fields = [
            'enabled' => [
                'title'   => 'Activer/Désactiver',
                'label'   => 'Activer Flash — Bitcoin Lightning',
                'type'    => 'checkbox',
                'default' => 'no',
            ],
            'title' => [
                'title'       => 'Titre',
                'type'        => 'text',
                'default'     => 'Payer avec Flash',
                'desc_tip'    => true,
                'description' => 'Texte affiché sur la page de paiement',
            ],
            'description' => [
                'title'       => 'Description',
                'type'        => 'textarea',
                'default'     => 'Payez instantanément via Mobile Money (MTN MoMo, Moov, Celtiis). Confirmation en quelques secondes.',
                'desc_tip'    => true,
            ],
            'merchant_id' => [
                'title'       => 'Merchant ID',
                'type'        => 'text',
                'desc_tip'    => true,
                'description' => 'Votre identifiant marchand Flash',
                'default'     => '',
            ],
            'api_key' => [
                'title'       => 'API Key',
                'type'        => 'text',
                'desc_tip'    => true,
                'description' => 'Votre clé API Flash (commence par sk_live_ ou sk_test_)',
                'default'     => '',
            ],
            'operator' => [
                'title'       => 'Opérateur par défaut',
                'type'        => 'select',
                'default'     => 'mtn',
                'desc_tip'    => true,
                'description' => 'Opérateur Mobile Money pré-sélectionné',
                'options'     => [
                    'mtn'     => 'MTN MoMo',
                    'moov'    => 'Moov Money',
                    'celtiis' => 'Celtiis',
                ],
            ],
            'mock_mode' => [
                'title'   => 'Mode démo',
                'label'   => 'Activer le mode démo (simulation de paiement)',
                'type'    => 'checkbox',
                'default' => 'no',
                'desc_tip' => true,
                'description' => 'En mode démo, les paiements sont simulés sans appel API réel',
            ],
        ];
    }

    /**
     * Champs de paiement sur la page checkout
     */
    public function payment_fields() {
        if ( $this->description ) {
            echo wpautop( wp_kses_post( $this->description ) );
        }

        // Champs pour le numéro de téléphone
        echo '<div style="margin-top: 16px;">';
        woocommerce_form_field(
            'flash_phone_number',
            [
                'type'        => 'tel',
                'label'       => 'Numéro Mobile Money',
                'placeholder' => '229 XX XX XX XX',
                'required'    => true,
                'class'       => [ 'form-row-wide' ],
            ],
            null
        );

        // Sélection opérateur
        echo '<p class="form-row form-row-wide" style="margin-bottom: 12px;">';
        echo '<label>Opérateur <span class="required">*</span></label>';
        echo '<select id="flash_operator" name="flash_operator" class="wc-enhanced-select" style="width:100%;">';
        $operators = [
            'mtn'     => 'MTN MoMo',
            'moov'    => 'Moov Money',
            'celtiis' => 'Celtiis',
        ];
        foreach ( $operators as $key => $label ) {
            $selected = $key === $this->operator ? 'selected' : '';
            echo '<option value="' . esc_attr( $key ) . '" ' . $selected . '>' . esc_html( $label ) . '</option>';
        }
        echo '</select>';
        echo '</p>';
        echo '</div>';
    }

    /**
     * Validation du checkout
     */
    public function validate_fields() {
        $phone = sanitize_text_field( $_POST['flash_phone_number'] ?? '' );
        if ( empty( $phone ) ) {
            wc_add_notice( 'Veuillez entrer votre numéro Mobile Money.', 'error' );
            return false;
        }
        // Validation basique du format
        if ( ! preg_match( '/^229\d{8}$/', str_replace( ' ', '', $phone ) ) ) {
            wc_add_notice( 'Numéro invalide. Format attendu : 229XXXXXXXX', 'error' );
            return false;
        }
        return true;
    }

    /**
     * Traitement du paiement
     */
    public function process_payment( $order_id ) {
        $order = wc_get_order( $order_id );

        // Récupérer les données du formulaire
        $phone    = sanitize_text_field( $_POST['flash_phone_number'] ?? '' );
        $operator = sanitize_text_field( $_POST['flash_operator'] ?? $this->operator );

        // Stocker dans les meta de la commande
        $order->update_meta_data( '_flash_phone', $phone );
        $order->update_meta_data( '_flash_operator', $operator );
        $order->update_meta_data( '_flash_amount', $order->get_total() );
        $order->update_meta_data( '_flash_currency', $order->get_currency() );
        $order->update_meta_data( '_flash_status', 'pending' );
        $order->save();

        // Stocker dans la session pour le callback AJAX
        WC()->session->set( 'flash_wc_pending_order', $order_id );

        // Retourner le résultat — rediriger vers la page de paiement
        return [
            'result'   => 'success',
            'redirect' => $this->get_return_url( $order ),
        ];
    }

    /**
     * Remboursement (optionnel — via API Flash)
     */
    public function process_refund( $order_id, $amount = null, $reason = '' ) {
        $order = wc_get_order( $order_id );
        $tx_id = $order->get_meta( '_flash_transaction_id', true );

        if ( empty( $tx_id ) ) {
            return new WP_Error( 'error', 'Aucune transaction Flash trouvée pour cette commande.' );
        }

        // TODO: Appeler l'API Flash pour le remboursement
        $order->add_order_note(
            sprintf( 'Remboursement demandé : %s — Raison : %s', $amount, $reason )
        );

        return true;
    }

    /**
     * Contenu de la page de remerciement
     */
    public function thankyou_page( $order_id ) {
        $order = wc_get_order( $order_id );
        $status = $order->get_meta( '_flash_status', true );

        if ( $status === 'pending' ) {
            echo '<div class="woocommerce-info" style="border-left: 3px solid #F97316;">
                <strong>Paiement Flash en attente</strong><br>
                Veuillez compléter le paiement via Mobile Money.
            </div>';
        } elseif ( $status === 'completed' ) {
            echo '<div class="woocommerce-order-received woocommerce-thankyou-order-received">
                <strong>Paiement confirmé</strong><br>
                Votre commande a été payée avec succès via Flash.
            </div>';
        }
    }
}

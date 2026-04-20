<?php
/**
 * Webhook Handler — Reçoit les notifications de paiement du backend Flash
 *
 * Ce handler écoute les webhooks entrants et met à jour les commandes
 * WooCommerce en conséquence.
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class Flash_WC_Webhook {

    public function __construct() {
        // Enregistrer le endpoint webhook WordPress
        add_action( 'rest_api_init', [ $this, 'register_routes' ] );
    }

    /**
     * Enregistrer les routes REST API pour les webhooks
     */
    public function register_routes() {
        register_rest_route( 'flash-wc/v1', '/webhook', [
            'methods'             => 'POST',
            'callback'            => [ $this, 'handle_webhook' ],
            'permission_callback' => [ $this, 'verify_signature' ],
        ] );
    }

    /**
     * Vérifier la signature HMAC du webhook
     */
    public function verify_signature( $request ) {
        $signature = $request->get_header( 'x_flash_signature' );
        if ( empty( $signature ) ) {
            return new WP_Error(
                'missing_signature',
                'Signature manquée',
                [ 'status' => 401 ]
            );
        }

        // Récupérer le secret
        $secret = get_option( 'flash_wc_webhook_secret', '' );
        if ( empty( $secret ) ) {
            return new WP_Error(
                'missing_secret',
                'Secret non configuré',
                [ 'status' => 500 ]
            );
        }

        // Vérifier
        $payload    = $request->get_body();
        $expected   = hash_hmac( 'sha256', $payload, $secret );

        if ( ! hash_equals( $expected, $signature ) ) {
            return new WP_Error(
                'invalid_signature',
                'Signature invalide',
                [ 'status' => 401 ]
            );
        }

        return true;
    }

    /**
     * Traiter le webhook reçu
     */
    public function handle_webhook( $request ) {
        $body = $request->get_json_params();

        if ( empty( $body ) ) {
            return new WP_Error(
                'empty_payload',
                'Payload vide',
                [ 'status' => 400 ]
            );
        }

        $type        = sanitize_text_field( $body['type'] ?? '' );
        $status      = sanitize_text_field( $body['status'] ?? '' );
        $reference   = sanitize_text_field( $body['reference'] ?? '' );
        $amount_xof  = floatval( $body['amount_xof'] ?? 0 );

        // Log
        error_log( sprintf(
            '[Flash WC] Webhook reçu — Type: %s | Status: %s | Reference: %s | Amount: %d XOF',
            $type, $status, $reference, $amount_xof
        ) );

        // Trouver la commande par référence
        $order = $this->find_order_by_reference( $reference );
        if ( ! $order ) {
            return new WP_Error(
                'order_not_found',
                'Commande non trouvée',
                [ 'status' => 404 ]
            );
        }

        // Mettre à jour selon le statut
        switch ( $status ) {
            case 'COMPLETED':
                $this->mark_order_completed( $order, $body );
                break;

            case 'PENDING':
                $this->mark_order_pending( $order, $body );
                break;

            case 'FAILED':
                $this->mark_order_failed( $order, $body );
                break;

            default:
                return new WP_Error(
                    'unknown_status',
                    'Statut inconnu',
                    [ 'status' => 400 ]
                );
        }

        return rest_ensure_response( [
            'success' => true,
            'message' => 'Commande mise à jour',
        ] );
    }

    /**
     * Trouver une commande par sa référence Flash
     */
    private function find_order_by_reference( $reference ) {
        // Chercher par référence Flash
        $orders = wc_get_orders( [
            'meta_key'   => '_flash_reference',
            'meta_value' => $reference,
            'limit'      => 1,
        ] );

        if ( ! empty( $orders ) ) {
            return $orders[0];
        }

        // Chercher par numéro de téléphone + montant (fallback)
        return null;
    }

    /**
     * Marquer la commande comme complétée
     */
    private function mark_order_completed( $order, $data ) {
        $order->payment_complete();
        $order->update_meta_data( '_flash_status', 'completed' );
        $order->update_meta_data( '_flash_reference', $data['reference'] ?? '' );
        $order->update_meta_data( '_flash_transaction_id', $data['id'] ?? '' );
        $order->update_meta_data( '_flash_completed_at', current_time( 'mysql' ) );
        $order->save();

        $order->add_order_note(
            sprintf(
                'Paiement Flash confirmé — Référence: %s — Transaction: %s — Montant: %s XOF',
                $data['reference'] ?? 'N/A',
                $data['id'] ?? 'N/A',
                number_format( $data['amount_xof'] ?? 0, 0, ',', ' ' )
            )
        );

        // Réduire le stock
        wc_reduce_stock_levels( $order->get_id() );

        // Vider le panier
        WC()->cart->empty_cart();

        error_log( '[Flash WC] Commande #' . $order->get_id() . ' marquée comme complétée' );
    }

    /**
     * Marquer la commande comme en attente
     */
    private function mark_order_pending( $order, $data ) {
        $order->update_meta_data( '_flash_status', 'pending' );
        $order->update_meta_data( '_flash_reference', $data['reference'] ?? '' );
        $order->save();

        $order->add_order_note(
            sprintf(
                '⏳ Paiement Flash en attente — Référence: %s',
                $data['reference'] ?? 'N/A'
            )
        );

        error_log( '[Flash WC] Commande #' . $order->get_id() . ' en attente' );
    }

    /**
     * Marquer la commande comme échouée
     */
    private function mark_order_failed( $order, $data ) {
        $order->update_status( 'failed', 'Échec du paiement Flash' );
        $order->update_meta_data( '_flash_status', 'failed' );
        $order->save();

        $order->add_order_note(
            sprintf(
                'Paiement Flash échoué — Référence: %s — Raison: %s',
                $data['reference'] ?? 'N/A',
                $data['error'] ?? 'Inconnue'
            )
        );

        error_log( '[Flash WC] Commande #' . $order->get_id() . ' échouée' );
    }
}

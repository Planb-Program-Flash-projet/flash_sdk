<?php
/**
 * Plugin Name: Flash — Bitcoin Lightning & Mobile Money
 * Plugin URI: https://bitcoinflash.xyz
 * Description: Acceptez les paiements via Bitcoin Lightning et Mobile Money (MTN MoMo, Moov, Celtiis) sur votre boutique WooCommerce.
 * Version: 1.0.0
 * Author: Flash SDK
 * Author URI: https://bitcoinflash.xyz
 * License: GPL v2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: flash-woocommerce
 * Domain Path: /languages
 * Requires at least: 5.8
 * Requires PHP: 7.4
 * WC requires at least: 5.0
 * WC tested up to: 8.0
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

// ── Constants ───────────────────────────────────────────────────────────────

define( 'FLASH_WC_VERSION', '1.0.0' );
define( 'FLASH_WC_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'FLASH_WC_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
define( 'FLASH_WC_API_BASE', 'https://staging.bitcoinflash.xyz/api/v1' );

// ── Check WooCommerce ──────────────────────────────────────────────────────

function flash_wc_check_woocommerce() {
    if ( ! class_exists( 'WooCommerce' ) ) {
        add_action( 'admin_notices', function() {
            ?>
            <div class="notice notice-error">
                <p>
                    <strong>Flash — Bitcoin Lightning</strong> nécessite
                    <a href="https://woocommerce.com">WooCommerce</a> pour fonctionner.
                </p>
            </div>
            <?php
        } );
        return false;
    }
    return true;
}

// ── Load Payment Gateway ───────────────────────────────────────────────────

add_action( 'plugins_loaded', function() {
    if ( ! flash_wc_check_woocommerce() ) {
        return;
    }

    // Include gateway class
    require_once FLASH_WC_PLUGIN_DIR . 'includes/class-flash-wc-gateway.php';

    // Include webhook handler
    require_once FLASH_WC_PLUGIN_DIR . 'includes/class-flash-wc-webhook.php';

    // Include admin settings
    require_once FLASH_WC_PLUGIN_DIR . 'includes/class-flash-wc-admin.php';

    // Register gateway
    add_filter( 'woocommerce_payment_gateways', function( $methods ) {
        $methods[] = 'Flash_WC_Gateway';
        return $methods;
    } );

    // Init webhook handler
    new Flash_WC_Webhook();

    // Init admin
    if ( is_admin() ) {
        new Flash_WC_Admin();
    }
}, 10 );

// ── Enqueue Frontend Scripts ────────────────────────────────────────────────

add_action( 'wp_enqueue_scripts', function() {
    $settings = get_option( 'woocommerce_flash_payment_settings', [] );
    if ( empty( $settings['enabled'] ) || $settings['enabled'] !== 'yes' ) {
        return;
    }

    // Flash Checkout CDN
    wp_enqueue_script(
        'flash-checkout',
        'https://cdn.bitcoinflash.xyz/v1/flash-checkout.min.js',
        [],
        FLASH_WC_VERSION,
        true
    );

    // Config
    $mock_mode = ! empty( $settings['mock_mode'] ) && $settings['mock_mode'] === 'yes';

    wp_add_inline_script(
        'flash-checkout',
        sprintf(
            "document.addEventListener('DOMContentLoaded', function() {
                if (typeof FlashCheckout !== 'undefined') {
                    FlashCheckout.init({
                        merchantId: '%s',
                        mockMode: %s,
                        currency: 'XOF',
                        onSuccess: function(data) {
                            console.log('[Flash] Paiement réussi:', data);
                            // Mettre à jour le statut de la commande
                            jQuery.post(wc_checkout_params.ajax_url, {
                                action: 'flash_wc_payment_success',
                                reference: data.reference,
                                transaction_id: data.transaction_id,
                                security: '%s'
                            });
                        },
                        onError: function(err) {
                            console.error('[Flash] Erreur:', err);
                        }
                    });
                }
            });",
            esc_js( $settings['merchant_id'] ?? '' ),
            $mock_mode ? 'true' : 'false',
            wp_create_nonce( 'flash_wc_payment' )
        ),
        'after'
    );
} );

// ── Handle Payment Success via AJAX ─────────────────────────────────────────

add_action( 'wp_ajax_flash_wc_payment_success', function() {
    check_ajax_referer( 'flash_wc_payment', 'security' );

    $reference  = sanitize_text_field( $_POST['reference'] ?? '' );
    $tx_id      = sanitize_text_field( $_POST['transaction_id'] ?? '' );

    // Récupérer la commande en session
    $order_id = WC()->session->get( 'flash_wc_pending_order' );
    if ( ! $order_id ) {
        wp_send_json_error( 'Commande non trouvée' );
    }

    $order = wc_get_order( $order_id );
    if ( ! $order ) {
        wp_send_json_error( 'Commande invalide' );
    }

    // Mettre à jour le statut
    $order->payment_complete();
    $order->add_order_note(
        sprintf(
            'Paiement Flash confirme — Référence: %s — Transaction: %s',
            $reference,
            $tx_id
        )
    );
    $order->update_meta_data( '_flash_reference', $reference );
    $order->update_meta_data( '_flash_transaction_id', $tx_id );
    $order->save();

    // Vider la session
    WC()->session->__unset( 'flash_wc_pending_order' );

    wp_send_json_success( 'Commande mise à jour' );
} );

// ── Plugin Activation ──────────────────────────────────────────────────────

register_activation_hook( __FILE__, function() {
    // Créer les webhooks WooCommerce
    add_option( 'flash_wc_webhook_secret', wp_generate_password( 64, false ) );

    // Créer la page de remerciement personnalisée
    add_option( 'flash_wc_activated', time() );
} );

// ── Settings Link ───────────────────────────────────────────────────────────

add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), function( $links ) {
    $settings_link = '<a href="' . admin_url( 'admin.php?page=wc-settings&tab=checkout&section=flash_payment' ) . '">Paramètres</a>';
    array_unshift( $links, $settings_link );
    return $links;
} );

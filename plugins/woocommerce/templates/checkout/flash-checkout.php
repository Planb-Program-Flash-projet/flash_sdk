<?php
/**
 * Template: Checkout page override — ajoute le bouton Flash Checkout
 *
 * Copier ce fichier dans :
 * your-theme/woocommerce/checkout/form-checkout.php
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

// Si le checkout est vide, ne rien afficher
if ( ! wc_get_page_id( 'checkout' ) > 0 ) {
    return;
}

// Vérifier que Flash est activé
$flash_settings = get_option( 'woocommerce_flash_payment_settings', [] );
$flash_enabled  = ! empty( $flash_settings['enabled'] ) && $flash_settings['enabled'] === 'yes';

?>

<?php if ( $flash_enabled ) : ?>
    <!-- Flash Checkout Container — injecté automatiquement -->
    <div id="flash-checkout-container" style="display:none;">
        <button
            data-flash-checkout="<?php echo esc_attr( WC()->cart->get_total( 'edit' ) ); ?>"
            data-flash-name="Commande WooCommerce"
            data-flash-operator="<?php echo esc_attr( $flash_settings['operator'] ?? 'mtn' ); ?>"
            class="button alt wc-forward"
        >
            Payer avec Flash
        </button>
    </div>

    <script>
    jQuery(document).ready(function($) {
        // Observer le checkout pour injecter Flash après les méthodes de paiement
        var observer = new MutationObserver(function() {
            var $paymentMethods = $('ul.wc_payment_methods');
            if ($paymentMethods.length && !$('#flash-checkout-injected').length) {
                $('#flash-checkout-container')
                    .attr('id', 'flash-checkout-injected')
                    .show()
                    .insertAfter($paymentMethods);
            }
        });

        observer.observe(document.body, { childList: true, subtree: true });
    });
    </script>
<?php endif; ?>

<?php
/**
 * Admin — Page de configuration du plugin Flash dans WordPress
 *
 * Ajoute une page de paramètres dédiée dans le menu WooCommerce
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class Flash_WC_Admin {

    public function __construct() {
        // Ajouter le lien "Configuration" dans la liste des plugins
        add_filter(
            'plugin_action_links_' . plugin_basename( FLASH_WC_PLUGIN_DIR . 'flash-woocommerce.php' ),
            [ $this, 'add_settings_link' ]
        );
    }

    /**
     * Ajouter le lien de configuration
     */
    public function add_settings_link( $links ) {
        $settings_link = '<a href="' . admin_url( 'admin.php?page=wc-settings&tab=checkout&section=flash_payment' ) . '">Configuration</a>';
        array_unshift( $links, $settings_link );
        return $links;
    }
}

# Flash — Plugin WooCommerce

> Acceptez les paiements via **Bitcoin Lightning** et **Mobile Money** (MTN MoMo, Moov, Celtiis) sur votre boutique WooCommerce.

## 📋 Prérequis

- **WordPress** 5.8+
- **WooCommerce** 5.0+
- **PHP** 7.4+
- Un compte marchand Flash ([bitcoinflash.xyz](https://bitcoinflash.xyz))

## 🚀 Installation

### Méthode 1 — Upload ZIP

1. Téléchargez le fichier `flash-woocommerce.zip`
2. Allez dans **WordPress Admin > Extensions > Ajouter**
3. Cliquez sur **Téléverser une extension**
4. Sélectionnez le fichier ZIP et cliquez sur **Installer maintenant**
5. Activez l'extension

### Méthode 2 — FTP / SFTP

1. Téléversez le dossier `flash-woocommerce` dans `/wp-content/plugins/`
2. Allez dans **WordPress Admin > Extensions**
3. Activez **Flash — Bitcoin Lightning & Mobile Money**

## ⚙️ Configuration

### 1. Activer la passerelle de paiement

1. Allez dans **WooCommerce > Paramètres > Paiements**
2. Trouvez **Flash — Bitcoin Lightning**
3. Activez le bouton (toggle ON)
4. Cliquez sur **Gérer**

### 2. Configurer vos identifiants

| Champ | Description |
|---|---|
| **Titre** | Texte affiché sur la page de paiement (ex: "Payer avec Flash") |
| **Description** | Instructions pour le client |
| **Merchant ID** | Votre ID utilisateur (depuis votre profil Flash) |
| **API Key** | Votre clé API Flash (`sk_live_...` ou `sk_test_...`) |
| **Opérateur par défaut** | MTN MoMo / Moov Money / Celtiis |
| **Mode démo** | Activez pour tester sans paiement réel |

### 3. Configurer les webhooks (optionnel mais recommandé)

Pour recevoir les notifications de paiement en temps réel :

1. Dans votre dashboard Flash, allez sur **Webhooks**
2. Cliquez sur **+ Nouveau webhook**
3. Entrez l'URL : `https://votre-site.com/wp-json/flash-wc/v1/webhook`
4. Copiez le secret HMAC
5. Ajoutez le secret dans le fichier `wp-config.php` :
   ```php
   define( 'FLASH_WC_WEBHOOK_SECRET', 'votre_secret_ici' );
   ```

## 💳 Flux de paiement

```
Client sur votre boutique
         │
         ▼
  Choisit "Payer avec Flash"
         │
         ▼
  Entre son numéro Mobile Money
  Choisit l'opérateur (MTN/Moov/Celtiis)
         │
         ▼
  Confirme le paiement
         │
         ▼
  ┌─── Mobile Money (débit XOF) ───┐
  │                                 │
  ▼                                 ▼
  Client débité              Flash reçoit
         │                                 │
         ▼                                 ▼
                          Conversion XOF → sats
                          Envoi au marchand via Lightning
         │                                 │
         ▼                                 ▼
  Commande WooCommerce mise à jour automatiquement
  (statut: "Terminée")
```

## Hooks & Filtres

### Modifier le montant envoyé à Flash

```php
add_filter( 'flash_wc_payment_amount', function( $amount, $order_id ) {
    // Ajouter des frais de service
    return $amount + 100; // +100 XOF
}, 10, 2 );
```

### Modifier la description du paiement

```php
add_filter( 'flash_wc_payment_description', function( $desc, $order ) {
    return 'Commande #' . $order->get_order_number() . ' — ' . $desc;
}, 10, 2 );
```

### Action après paiement réussi

```php
add_action( 'flash_wc_payment_completed', function( $order_id, $data ) {
    // Envoyer un email personnalisé
    // Mettre à jour un CRM
    // Ajouter des points de fidélité
}, 10, 2 );
```

## 🧪 Test en mode démo

1. Activez le **Mode démo** dans les paramètres
2. Passez une commande test
3. Le paiement sera simulé (délai de 1-2 secondes)
4. La commande sera marquée comme "Terminée" automatiquement

## 📁 Structure du plugin

```
flash-woocommerce/
├── flash-woocommerce.php          # Fichier principal
├── includes/
│   ├── class-flash-wc-gateway.php # Passerelle de paiement
│   ├── class-flash-wc-webhook.php # Gestion des webhooks
│   └── class-flash-wc-admin.php   # Configuration admin
├── templates/
│   └── checkout/
│       └── flash-checkout.php     # Template de checkout
├── assets/
│   └── icon.svg                   # Icône de paiement
└── README.md                      # Ce fichier
```

## 🐛 Résolution de problèmes

### Le bouton Flash n'apparaît pas au checkout

1. Vérifiez que le plugin est **activé**
2. Vérifiez que **Flash est activé** dans WooCommerce > Paramètres > Paiements
3. Videz le cache WordPress et le cache navigateur

### Le paiement échoue

1. Vérifiez vos identifiants (ID utilisateur, token JWT)
2. Activez le **Mode démo** pour tester sans appel API
3. Consultez les logs : WooCommerce > Statut > Journaux

### Les webhooks ne fonctionnent pas

1. Vérifiez que l'URL du webhook est correcte
2. Vérifiez le secret HMAC
3. Testez avec un outil comme [webhook.site](https://webhook.site)

## 📞 Support

- **Documentation** : https://docs.bitcoinflash.xyz
- **Site** : https://bitcoinflash.xyz
- **Telegram** : @maurientz
- **Email** : olaniranlaurent@bitcoinflash.xyz

## 📄 Licence

GPL v2 ou ultérieur. Voir [LICENSE](LICENSE).

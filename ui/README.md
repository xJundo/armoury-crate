# Zephyrus Control Deck (ZCD)

Application de contrôle pour PC portables ASUS ROG (compatible Linux via `asusctl`).

## État du Projet
- **Backend (Rust)** : Connecté au daemon système `asusd` via DBus.
- **Frontend (Tauri/React)** : Interface utilisateur graphiques pour piloter les ventilateurs et l'éclairage.

## 1. Prérequis

### Paquets Système
Assurez-vous d'avoir les dépendances de Tauri (WebKit2GTK, etc.) installées (voir [Tauri Prerequisites](https://tauri.app/start/prerequisites/)).

### Service asusd
Ce projet est une interface pour `asusd`. Le service doit être actif sur votre machine.
```bash
# Vérifier le statut
systemctl status asusd

# Si nécessaire, le démarrer
sudo systemctl start asusd
```

## 2. Démarrage Rapide

Le projet utilise **PNPM** et **Cargo**.

1. **Installer les dépendances Frontend :**
   ```bash
   cd ui
   pnpm install
   ```

2. **Lancer l'application en mode Développement :**
   ```bash
   # Depuis le dossier 'ui'
   pnpm tauri dev
   ```
   Ceci compilera le backend Rust (qui inclut le client DBus) et lancera l'interface React.

## 3. Fonctionnalités Actives
* **Ventilation** : L'application de courbes personnalisées envoie désormais les commandes réelles au hardware via DBus.
* **Éclairage** :
    * Activation/Désactivation du Slash Lighting.
    * Réglage de la luminosité (Slash & AniMe Matrix).
* **Profils** : Changement de mode (Silent / Performance / Turbo) effectif.

## 4. Troubleshooting
* **Erreur DBus / "Offline Mode"** : Si l'application logue "Running in offline/mock mode", cela signifie qu'elle n'arrive pas à contacter `xyz.ljones.Asusd` sur le bus système. Vérifiez que `asusd` tourne.
* **Compilation** : Si `cargo build` échoue, vérifiez vos dépendances GTK/WebKit (voir section 1).

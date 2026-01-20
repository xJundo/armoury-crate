# Guide de Test et Développement - Zephyrus Control Deck (ZCD)

Ce document récapitule les commandes nécessaires pour compiler et tester les différentes parties du projet.

## 1. Prérequis Système (Linux)

Le projet utilise Tauri v2, qui nécessite des dépendances système (notamment pour WebKit). Si la compilation échoue, assurez-vous d'avoir installé les paquets nécessaires.

Sur Ubuntu/Debian :
```bash
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev \
    build-essential \
    curl \
    wget \
    file \
    libssl-dev \
    libgtk-3-dev \
    libayatana-appindicator3-dev \
    librsvg2-dev
```

Sur Fedora :
```bash
sudo dnf install webkit2gtk4.1-devel \
    openssl-devel \
    curl \
    wget \
    file \
    gtk3-devel \
    libayatana-appindicator-gtk3-devel \
    librsvg2-devel
```

Sur Arch Linux :
```bash
sudo pacman -S webkit2gtk-4.1 \
    base-devel \
    curl \
    wget \
    openssl \
    appmenu-gtk-module \
    gtk3 \
    libappindicator-gtk3 \
    librsvg
```

## 2. Tester le Backend (Core)

Le module `core` contient la logique métier (Daemon). Pour vérifier qu'il compile :

```bash
# Compiler uniquement le core
cargo build -p zcd_core
```

## 3. Tester l'Interface Utilisateur (Tauri)

L'interface se trouve dans le dossier `ui/`. Elle nécessite `pnpm`.

### Installation des dépendances JS
Une seule fois au début ou après un nettoyage :

```bash
cd ui
pnpm install
```

### Lancer en mode Développement
Cette commande lance à la fois le serveur Vite (Frontend) et compile le binaire Rust (Backend Tauri). Elle ouvre une fenêtre d'application avec le Hot-Module-Reload (HMR).

```bash
# Depuis le dossier ui/
pnpm tauri dev
```

### Résolution des problèmes courants
- **Erreur Tailwind** : Si le style ne s'applique pas, assurez-vous que `pnpm install` a bien été exécuté dans `ui/`.
- **Permissions** : L'accès aux périphériques ASUS nécessite généralement des droits root ou une règle udev. En développement sans root, le mode "Mock" simule les capteurs.

## 4. Structure du Projet

*   `core/` : Logique Rust pure (indépendant de l'UI).
*   `ui/` : Application Frontend (React 19 + TypeScript + Vite + Tailwind v4).
*   `ui/src-tauri/` : Couche d'adaptation Tauri (fait le pont entre `ui` et `core`).
*   `asusctl/` : Submodule contenant les drivers bas niveau.

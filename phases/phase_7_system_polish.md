# Phase 7 : Système, Sécurité & Distribution

Cette dernière phase transforme le prototype en produit installable et sûr pour un utilisateur Linux standard.

## Objectifs Principaux
1.  Gérer la persistance de configuration (TOML).
2.  Résoudre les problèmes de privilèges (Polkit/Udev).
3.  Packager l'application.

## Instructions Détaillées pour l'IA

### 7.1. Persistance (Configuration)
-   **Localisation** : `$XDG_CONFIG_HOME/zcd/config.toml`.
-   **Structs** : Utiliser `serde` pour sérialiser/désérialiser le `SystemState` (ou une version allégée `UserConfig`).
-   **Cycle de vie** :
    -   Boot : Charger config.toml. Si erreur/absent -> Charger défauts safe.
    -   Runtime : Sauvegarder sur changement explicite (Bouton "Save Profile") ou intervalle régulier.

### 7.2. Gestion des Privilèges
-   **Problème** : Écrire dans `/sys/class/leds` ou changer les ventilateurs demande souvent Root.
-   **Stratégie 1 (Recommandée V1 - Udev)** :
    -   Créer un script `install_rules.sh` qui génère un fichier `/etc/udev/rules.d/99-asus-zcd.rules`.
    -   Ce fichier donne les droits `rw` au groupe `users` (ou un groupe dédié `asus-users`) sur les path USB et HID spécifiques d'ASUS.
-   **Stratégie 2 (Alternative - Sidecar Root)** :
    -   Configurer Tauri pour lancer un binaire helper avec `pkexec` si les droits manquent.

### 7.3. Optimisation & Lazy Loading
-   **Frontend** : Vérifier que les bundles JS sont séparés (Code Splitting). Le code de l'éditeur d'animation ne doit pas charger si on est sur la page Fans.
-   **Backend** : Vérifier que le polling ne consomme pas de CPU inutilement (ajuster le sleep time).

### 7.4. Packaging
-   Préparer les fichiers pour :
    -   `.deb` (Debian/Ubuntu).
    -   `PKGBUILD` (Arch Linux AUR).
    -   `AppImage` (Universel).

## Livrables
-   Système de Sauvegarde/Chargement des profils fonctionnel.
-   Script d'installation de règles Udev.
-   Application packagée prête à être distribuée.

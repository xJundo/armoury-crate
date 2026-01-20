# Phase 1 : Initialisation de l'Environnement & Scaffolding du Workspace

Cette phase pose les fondations du projet "Zephyrus Control Deck" (ZCD). L'objectif est de configurer un environnement de développement Rust robuste, intégrant Tauri et le submodule `asusctl` sans ambiguïté.

## Objectifs Principaux
1.  Créer la structure de fichiers du Workspace Cargo.
2.  Initialiser l'application Tauri v2 (Frontend + Backend Host).
3.  Configurer l'injection de dépendance locale pour `asusctl`.

## Instructions Détaillées pour l'IA

### 1.1. Structure du Cargo Workspace
-   **Action** : Initialiser un nouveau Cargo Workspace à la racine du projet.
-   **Fichier** : `Cargo.toml` (racine).
-   **Configuration** :
    -   Définir `[workspace]`.
    -   Membres :
        -   `"core"` (Le daemon/backend logique, crate binaire ou lib).
        -   `"ui"` (Le dossier de l'app Tauri, généralement `src-tauri` agit comme le crate binaire principal, à adapter selon la préférence d'architecture : soit `ui` appelle `core` comme lib, soit `core` est le binaire qui lance Tauri. *Recommendation : `src-tauri` dépend de `core`*).
    -   Exclure le submodule `asusctl` du build par défaut si nécessaire, ou l'inclure explicitement si le build global le supporte.

### 1.2. Intégration du Submodule `asusctl`
-   **Contexte** : Le dossier `asusctl/` existe déjà à la racine.
-   **Action** : Configurer les dépendances pour utiliser le code source local.
-   **Implementation** :
    -   Dans `core/Cargo.toml` (à créer), ajouter :
        ```toml
        [dependencies]
        asusctl = { path = "../asusctl/asusctl-crate" } # Vérifier le chemin exact du crate interne
        rog-anime = { path = "../asusctl/rog-anime" }   # Si besoin d'accès direct
        ```
    -   **Validation** : Créer un `main.rs` minimal dans `core` qui importe une structure de `asusctl` (ex: `FanCurve` ou similaire) et compile avec succès.

### 1.3. Initialisation Tauri
-   **Action** : Initialiser un projet Tauri standard.
-   **Tech Stack** :
    -   Package Manager : `pnpm` ou `npm`.
    -   Frontend : React + TypeScript + Vite.
    -   Rust : setup dans `ui/src-tauri`.
-   **Architecture** :
    -   Le dossier `ui` contiendra toute la partie web.
    -   Le `Cargo.toml` de `ui/src-tauri` doit dépendre de notre crate local `core` :
        ```toml
        [dependencies]
        core = { path = "../../core" }
        ```

### 1.4. Vérification
-   Lancer `cargo build` à la racine doit compiler `asusctl`, `core`, et `ui`.
-   Lancer `pnpm tauri dev` doit ouvrir une fenêtre "Hello World".

## Livrables
-   `Cargo.toml` (Workspace root).
-   Crate `core` initialisé avec dépendance locale `asusctl`.
-   Projet Tauri fonctionnel dans `ui`.
-   Preuve de compilation réussie.

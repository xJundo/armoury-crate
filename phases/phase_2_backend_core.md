# Phase 2 : Architecture Backend Core (State & Concurrence)

Cette phase implémente le cœur logique de l'application : le "State Keeper". Il doit gérer l'état de la machine de manière thread-safe et asynchrone, indépendamment de l'interface graphique.

## Objectifs Principaux
1.  Implémenter le Singleton `SystemState`.
2.  Mettre en place le Runtime Async (`tokio`) et la boucle de monitoring.
3.  Définir l'architecture modulaire via le trait `FeatureModule`.

## Instructions Détaillées pour l'IA

### 2.1. Le Singleton `SystemState`
-   **Fichier** : `core/src/state.rs`.
-   **Structure** : Créer une struct `SystemState` contenant les données "hot" :
    -   `fan_profiles` (Status actuel).
    -   `lighting_config` (Pattern actif).
    -   `sensors` (Températures CPU/GPU, RPM ventilateurs).
-   **Accès** : Envelopper cette struct dans un `Arc<Mutex<SystemState>>` ou `Arc<RwLock<SystemState>>` pour permettre l'accès partagé entre le thread UI et le thread de monitoring.

### 2.2. Boucle de Monitoring (Polling Loop)
-   **Action** : Créer un service de fond qui rafraîchit les capteurs.
-   **Implementation** :
    -   Utiliser `tokio::spawn` pour lancer une "green thread".
    -   Boucle infinie (`loop`) avec un `tokio::time::sleep` (ex: 1 ou 2 secondes).
    -   Dans la boucle : Lire les capteurs (mockés pour l'instant ou via `asusctl` si simple) et mettre à jour le `SystemState` sous verrou.
    -   **Important** : Ce thread ne doit jamais bloquer le thread principal.

### 2.3. Architecture Modulaire (`FeatureModule`)
-   **Pattern** : Trait-based plugin system.
-   **Définition** : Dans `core/src/modules/mod.rs`, définir le trait :
    ```rust
    pub trait FeatureModule: Send + Sync {
        /// Initialisation (chargement config, check hardware)
        fn init(&self, state: Arc<Mutex<SystemState>>) -> anyhow::Result<()>;

        /// Récupérer un état sérialisable pour l'UI
        fn get_status(&self) -> serde_json::Value;

        /// Exécuter une commande venant de l'UI
        fn execute_command(&self, command: &str, data: serde_json::Value) -> anyhow::Result<()>;
    }
    ```
-   **Registre** : Créer un `ModuleManager` qui détient un `Vec<Box<dyn FeatureModule>>`.

### 2.4. Initialisation dans Tauri
-   Dans `ui/src-tauri/src/main.rs`, instancier le `SystemState` et le `ModuleManager`.
-   Injecter l'état dans le contexte Tauri (`app.manage(...)`).

## Livrables
-   Code source pour `SystemState` avec Thread Safety.
-   Boucle `tokio` fonctionnelle (logs montrant le "polling").
-   Trait `FeatureModule` défini.
-   Intégration basique dans le point d'entrée de l'application.

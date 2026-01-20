# Phase 5 : Fondations Frontend & UI Performance

Cette phase construit l'interface utilisateur visible, en commençant par l'architecture React et le module le plus critique : les ventilateurs.

## Objectifs Principaux
1.  Configurer l'architecture React (Routing, Context, Layout).
2.  Mettre en place le pont IPC (Tauri -> Rust).
3.  Développer l'éditeur de courbes de ventilation (UI).

## Instructions Détaillées pour l'IA

### 5.1. Architecture React
-   **Structure** :
    -   `components/common` : Boutons, sliders style "ROG/Cyberpunk".
    -   `layouts/MainLayout` : Sidebar de navigation, Header avec état global (Températures).
    -   `pages/` : FanCurves, Lighting, Dashboard.
-   **State Management** : Utiliser React Context ou Zustand pour stocker les données reçues du backend (le `SystemState` mirror).

### 5.2. Pont IPC (Inter-Process Communication)
-   **Wrapper** : Créer un fichier `src/api/rust.ts`.
-   **Fonctions** :
    -   `invoke('get_system_status')`
    -   `invoke('apply_fan_curve', { ... })`
    -   Ecouter les événements périodiques (ex: mise à jour des températures toutes les secondes).

### 5.3. Éditeur de Courbes (Fan UI)
-   **Library** : Utiliser `Recharts`, `Chart.js` ou implémenter un SVG interactif custom (recommandé pour des courbes de Bézier contrôlables).
-   **Interactions** :
    -   Points draggables (glisser-déposer) pour ajuster la courbe.
    -   Visualisation en temps réel : Afficher un point témoin sur la courbe indiquant la température/RPM actuelle.
-   **Data Flow** :
    -   `onChange` -> Met à jour le state React local.
    -   Bouton "Apply" -> Envoie la courbe au Rust (`discretize_curve`).

## Livrables
-   Shell de l'application (Navigation fonctionnelle).
-   Affichage temps réel des températures (Header).
-   Éditeur de courbes de ventilation interactif et connecté au backend.

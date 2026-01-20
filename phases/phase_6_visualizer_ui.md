# Phase 6 : Visualiseurs Avancés (UI Lighting)

Cette phase se concentre sur l'expérience utilisateur "Wow" : dessiner sur son laptop.

## Objectifs Principaux
1.  Créer l'éditeur Slash Lighting (Canvas HTML5).
2.  Implémenter le mapper SVG pour le clavier (Aura).
3.  Boucle de Live Preview optimisée.

## Instructions Détaillées pour l'IA

### 6.1. Éditeur Slash Lighting
-   **Tech** : HTML5 `<canvas>`.
-   **Fonctionnalités** :
    -   Outils de dessin : Pinceau, Gomme, Formes.
    -   Timeline d'animation : Gérer plusieurs frames (Keyframes).
-   **Preview** :
    -   Superposer une grille semi-transparente représentant la résolution réelle du Slash Light pour guider l'utilisateur.

### 6.2. Mapper Clavier (Aura UI)
-   **Assets** : SVG du clavier (ISO/ANSI). Chaque touche est un `<path>` ou `<g>` avec un ID unique.
-   **Interactivité** :
    -   Clic sur une touche -> Sélectionne la zone.
    -   Color Picker -> Applique la couleur à la sélection.
    -   Multi-sélection (Lasso ou Ctrl+Click).

### 6.3. Boucle Live Preview
-   **Défi** : Latence.
-   **Solution** :
    -   Ne pas envoyer chaque pixel individuellement.
    -   Sérialiser le canvas/les couleurs en un buffer binaire (`Uint8Array`).
    -   Envoyer à Rust via une commande Tauri optimisée (éviter la sérialisation JSON lourde pour les gros blobs si possible, ou utiliser le binaire direct).
    -   Throttle : Limiter l'envoi à 30fps max pour ne pas saturer le bus USB/IPC.

## Livrables
-   Page "Slash Lighting" avec dessin fonctionnel.
-   Page "Aura" avec clavier cliquable.
-   Mode "Live Preview" qui reflète les actions UI sur le hardware réel.

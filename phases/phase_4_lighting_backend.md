# Phase 4 : Moteur d'Éclairage (Backend)

Cette phase concerne l'intégration de `rog-anime` et la gestion bas niveau des LEDs. Nous construisons le "Driver Visuel" côté Rust.

## Objectifs Principaux
1.  Créer une abstraction "Canvas Virtuel" pour le Slash Lighting.
2.  Intégrer le crate `rog-anime` pour piloter le hardware.
3.  Gérer le pipeline de rendu (Frame Buffer).

## Instructions Détaillées pour l'IA

### 4.1. Abstraction Matrice (`VirtualCanvas`)
-   **Concept** : Découpler la logique de dessin de la disposition physique des LEDs.
-   **Struct** : `VirtualCanvas` (ex: grille 100x20 ou résolution adaptée au ratio du Slash Light).
-   **Méthodes** :
    -   `set_pixel(x, y, brightness/color)`
    -   `clear()`
    -   `draw_line(...)`

### 4.2. Intégration `rog-anime`
-   **Module** : `core/src/modules/lighting.rs`.
-   **Responsabilité** :
    -   Initialiser la connexion USB via `rog-anime`.
    -   Détecter le modèle précis (GA401, GA403, etc.) pour charger le bon mapping physique.
    -   **Mapping** : Convertir le `VirtualCanvas` en paquets USB compréhensibles par le hardware. Chaque pixel du canvas virtuel doit savoir quelles LEDs physiques il affecte (1-to-many ou nearest-neighbor).

### 4.3. Pipeline de Rendu
-   **Mode Direct** : Pour la preview live, le backend doit recevoir des frames très rapidement (~30-60fps).
-   **Optimisation** :
    -   Éviter les allocations mémoire inutiles dans la boucle chaude.
    -   Implémenter un mécanisme de "double buffering" si nécessaire : un buffer en cours de modification, un buffer en cours d'envoi USB.

### 4.4. Gestion Clavier (Aura)
-   Implémenter un contrôleur basique pour le clavier.
-   Maper les zones logiques (Z1, Z2, Z3, Z4 ou Per-Key) aux appels `asusctl`/`rog-aura`.

## Livrables
-   Struct `VirtualCanvas` et logique de dessin basique.
-   Communication USB réussie avec le contrôleur LED (test simple : allumer tout).
-   Pipeline de transformation `Canvas -> USB Packets`.

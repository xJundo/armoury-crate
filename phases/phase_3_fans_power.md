# Phase 3 : Contrôle Hardware - Ventilation & Performance

Cette phase connecte la logique abstraite au matériel réel via `asusctl`, en se concentrant sur la fonctionnalité critique des courbes de ventilation.

## Objectifs Principaux
1.  Implémenter le `FeatureModule` pour les ventilateurs (`FanControlModule`).
2.  Développer l'algorithme d'interpolation (Bézier -> 8 points).
3.  Mettre en place les sécurités (Sanity Check).

## Instructions Détaillées pour l'IA

### 3.1. Module Ventilation (`FanControlModule`)
-   **Fichier** : `core/src/modules/fan.rs`.
-   **Implementation** : Implémenter le trait `FeatureModule`.
-   **Dépendances** : Utiliser les structs de `asusctl` (ex: `FanCurve`, `ThermalPolicy`) pour interagir avec le système.
-   **Commandes IPC** : Gérer des commandes comme `"apply_curve"`, `"set_mode"` (Silent/Perf/Turbo).

### 3.2. Algorithme d'Interpolation
-   **Problème** : L'UI enverra une définition mathématique (ex: points de contrôle Bézier). Le BIOS ASUS attend 8 paires (Température, %) fixes.
-   **Logique** :
    -   Fonction `discretize_curve(bezier_points: Vec<Point>) -> [u8; 8]`.
    -   Cette fonction doit échantillonner la courbe aux températures fixes attendues par le firmware (souvent tous les 10°C ou intervalles custom selon le modèle).
    -   Si le modèle le permet, configurer les seuils de température eux-mêmes.

### 3.3. Sanity Checks (Sécurité Critique)
-   **Règle** : Ne jamais faire confiance à l'UI.
-   **Validations** avant application :
    -   `percentage` ne doit jamais diminuer quand `temperature` augmente (Hystérésis/Monotonie).
    -   **Hard Limit** : Interdire < 20% RPM au-dessus de 80°C.
    -   Clamper les valeurs entre min_rpm et max_rpm supportés.
-   **Fallback** : Si la validation échoue, rejeter la commande et logger une erreur, ne PAS appliquer.

### 3.4. Tests Unitaires
-   Écrire des tests unitaires Rust pour `discretize_curve` et les `sanity_checks`.
-   Vérifier que des entrées aberrantes du frontend sont bien rejetées.

## Livrables
-   Module `FanControlModule` fonctionnel (backend).
-   Algo d'interpolation testé.
-   Système de validation de sécurité actif.

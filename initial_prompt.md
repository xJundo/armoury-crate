# Design Document : Zephyrus Control Deck (ZCD) - Architecture & Logique

## 1. Stratégie d'Intégration du Submodule (`asusctl`)

L'erreur classique est de traiter `asusctl` comme une boite noire CLI. Ici, nous l'intégrons au niveau **source**.

* **Logique du Workspace Cargo :** Le projet doit être un **Cargo Workspace** à la racine.
* Membre 1 : `core` (Ton Daemon/Backend).
* Membre 2 : `ui` (Tauri wrapper).
* Membre externe : `asusctl` (le submodule).


* **Dependency Injection :** Dans ton `Cargo.toml`, on ne tire pas `asusctl` depuis crates.io. On utilise `path = "./asusctl/asusctl-crate"`. Cela permet d'exposer les *structs* internes (comme `FanCurve`, `AniProfile`) directement dans ton code Rust.
* **Safety :** Comme `asusctl` évolue, le submodule fige la version. Ton code ne cassera pas si `asusctl` met à jour son API publique sur internet.

## 2. Architecture Backend : Le Daemon (Rust)

Le backend n'est pas juste un passe-plat. Il doit être le "State Keeper" (Gardien de l'état).

### A. Le Pattern "Actor-Based" ou "Shared State"

L'application ne doit pas interroger le hardware à chaque frame de l'UI (trop lent).

* **Le Singleton `SystemState` :** Une structure Rust protégée par un `Arc<Mutex<>>` ou `RwLock` qui contient :
* `current_fan_profile` (Silent/Performance/Turbo)
* `slash_lighting_config` (Pattern actuel, luminosité)
* `sensor_data` (Températures, RPM - mis à jour par un thread séparé).


* **Thread de Polling (Monitoring) :** Un thread léger (`tokio::spawn`) qui boucle toutes les 1 ou 2 secondes pour lire les capteurs thermiques et mettre à jour le `SystemState`. L'UI vient lire ce state, elle ne touche pas au hardware directement.

### B. Gestion des Privilèges (Le point critique Linux)

* **Problème :** Changer la couleur du clavier est "user-level", mais changer la courbe de ventilation nécessite souvent "root" ou des règles udev spécifiques.
* **Solution :** Utiliser **Polkit** ou dbus si possible, mais pour simplifier dans un premier temps : le binaire Tauri peut lancer un "sidecar" (le daemon) avec élévation si nécessaire, ou mieux, s'appuyer sur le service systemd `asusd` existant via ses bindings dbus si disponibles dans le crate, sinon implémenter un mini-service privilégié.
* **Approche recommandée pour V1 :** Utiliser les bindings Rust directs. Si l'écriture dans `/sys/class/...` échoue, l'appli demandera les droits ou s'appuiera sur des règles udev que l'utilisateur devra installer (fournir un script `setup.sh` qui installe les règles udev pour `/sys/class/leds` et les interfaces hwmon).

## 3. Logique du Module "Slash Lighting" & "Aura" (Le Visualiseur)

C'est ici que se joue l'UX. Il ne s'agit pas d'envoyer une commande "set red".

### A. Abstraction de la Matrice (Slash Light)

Le Slash Lighting du GA403 est physiquement une série de LEDs, mais logiquement, nous devons le traiter comme un **Canvas virtuel**.

* **Backend (Rust) :** Il doit accepter une "Frame" ou une "Animation" (suite de Frames). Une frame est un tableau de pixels (ou booléens si monochrome, ou RGB). Le backend mappe ce tableau virtuel vers les adresses physiques des LEDs via le crate `rog-anime` (présent dans le submodule).
* **Frontend (Canvas API) :**
1. On dessine la forme du Slash Light en SVG ou HTML Canvas.
2. On superpose une "grille" logique.
3. L'utilisateur peint sur la grille.
4. **La boucle de prévisualisation :** JS génère les données JSON de la grille  Rust (IPC)  Rust applique temporairement au hardware (si mode "Live Preview" activé).



### B. Clavier (Aura)

* **Logique de Mapping :** Il faut mapper les codes touches (Keycodes) aux zones LED. `asusctl` fournit souvent des mappings génériques (Zone 1, Zone 2, Zone 3 pour le RGB 3-zones, ou Per-Key).
* **UI Prédictive :** L'UI doit charger une map SVG du clavier ISO/ANSI. Chaque path SVG a un ID qui correspond à une zone LED. Cliquer sur le SVG met à jour l'état React, qui envoie la config couleur au backend.

## 4. Logique du Module "Fan Curves" (Interpolation)

Le hardware est stupide : il accepte 8 points hexadécimaux bruts (ex: `30°C=0%`, `40°C=10%`). L'utilisateur veut de la fluidité.

* **Le problème mathématique :** L'utilisateur dessine une courbe complexe (Bézier).
* **L'Algorithme de Backend :**
1. L'UI envoie les points de contrôle de la courbe de Bézier.
2. Le Backend Rust doit "discrétiser" cette courbe : il échantillonne la courbe mathématique aux intervalles fixes acceptés par le firmware (les 8 points fixes du BIOS ASUS).
3. Il applique ensuite ces 8 points via `asusctl`.


* **Sécurité :** Le backend doit implémenter un "Sanity Check" (ex: interdire 0% de ventilation à 90°C) avant d'envoyer au BIOS pour ne pas griller la machine.

## 5. Extensibilité & Modularité (Plugin System)

Pour respecter ta demande de "code modulaire" :

* **Architecture "Trait-based" en Rust :** Créer un Trait `FeatureModule` :
```rust
trait FeatureModule {
    fn init(&self);
    fn get_status(&self) -> JsonValue;
    fn execute_command(&self, cmd: &str, payload: JsonValue) -> Result<...>;
}

```


Chaque fonctionnalité (Lighting, Fan, Power) est une `struct` qui implémente ce Trait. Le `main.rs` itère simplement sur une liste de modules chargés.
* **Frontend Lazy Loading :** Utiliser `React.lazy` ou l'équivalent. Chaque onglet est un bundle séparé. Si je n'ouvre jamais l'onglet "Macros", le code JS de gestion des macros n'est pas chargé/exécuté.

## 6# Design Document : Zephyrus Control Deck (ZCD) - Architecture & Logique

## 1. Stratégie d'Intégration du Submodule (`asusctl`)

L'erreur classique est de traiter `asusctl` comme une boite noire CLI. Ici, nous l'intégrons au niveau **source**.

* **Logique du Workspace Cargo :** Le projet doit être un **Cargo Workspace** à la racine.
* Membre 1 : `core` (Ton Daemon/Backend).
* Membre 2 : `ui` (Tauri wrapper).
* Membre externe : `asusctl` (le submodule).


* **Dependency Injection :** Dans ton `Cargo.toml`, on ne tire pas `asusctl` depuis crates.io. On utilise `path = "./asusctl/asusctl-crate"`. Cela permet d'exposer les *structs* internes (comme `FanCurve`, `AniProfile`) directement dans ton code Rust.
* **Safety :** Comme `asusctl` évolue, le submodule fige la version. Ton code ne cassera pas si `asusctl` met à jour son API publique sur internet.

## 2. Architecture Backend : Le Daemon (Rust)

Le backend n'est pas juste un passe-plat. Il doit être le "State Keeper" (Gardien de l'état).

### A. Le Pattern "Actor-Based" ou "Shared State"

L'application ne doit pas interroger le hardware à chaque frame de l'UI (trop lent).

* **Le Singleton `SystemState` :** Une structure Rust protégée par un `Arc<Mutex<>>` ou `RwLock` qui contient :
* `current_fan_profile` (Silent/Performance/Turbo)
* `slash_lighting_config` (Pattern actuel, luminosité)
* `sensor_data` (Températures, RPM - mis à jour par un thread séparé).


* **Thread de Polling (Monitoring) :** Un thread léger (`tokio::spawn`) qui boucle toutes les 1 ou 2 secondes pour lire les capteurs thermiques et mettre à jour le `SystemState`. L'UI vient lire ce state, elle ne touche pas au hardware directement.

### B. Gestion des Privilèges (Le point critique Linux)

* **Problème :** Changer la couleur du clavier est "user-level", mais changer la courbe de ventilation nécessite souvent "root" ou des règles udev spécifiques.
* **Solution :** Utiliser **Polkit** ou dbus si possible, mais pour simplifier dans un premier temps : le binaire Tauri peut lancer un "sidecar" (le daemon) avec élévation si nécessaire, ou mieux, s'appuyer sur le service systemd `asusd` existant via ses bindings dbus si disponibles dans le crate, sinon implémenter un mini-service privilégié.
* **Approche recommandée pour V1 :** Utiliser les bindings Rust directs. Si l'écriture dans `/sys/class/...` échoue, l'appli demandera les droits ou s'appuiera sur des règles udev que l'utilisateur devra installer (fournir un script `setup.sh` qui installe les règles udev pour `/sys/class/leds` et les interfaces hwmon).

## 3. Logique du Module "Slash Lighting" & "Aura" (Le Visualiseur)

C'est ici que se joue l'UX. Il ne s'agit pas d'envoyer une commande "set red".

### A. Abstraction de la Matrice (Slash Light)

Le Slash Lighting du GA403 est physiquement une série de LEDs, mais logiquement, nous devons le traiter comme un **Canvas virtuel**.

* **Backend (Rust) :** Il doit accepter une "Frame" ou une "Animation" (suite de Frames). Une frame est un tableau de pixels (ou booléens si monochrome, ou RGB). Le backend mappe ce tableau virtuel vers les adresses physiques des LEDs via le crate `rog-anime` (présent dans le submodule).
* **Frontend (Canvas API) :**
1. On dessine la forme du Slash Light en SVG ou HTML Canvas.
2. On superpose une "grille" logique.
3. L'utilisateur peint sur la grille.
4. **La boucle de prévisualisation :** JS génère les données JSON de la grille  Rust (IPC)  Rust applique temporairement au hardware (si mode "Live Preview" activé).



### B. Clavier (Aura)

* **Logique de Mapping :** Il faut mapper les codes touches (Keycodes) aux zones LED. `asusctl` fournit souvent des mappings génériques (Zone 1, Zone 2, Zone 3 pour le RGB 3-zones, ou Per-Key).
* **UI Prédictive :** L'UI doit charger une map SVG du clavier ISO/ANSI. Chaque path SVG a un ID qui correspond à une zone LED. Cliquer sur le SVG met à jour l'état React, qui envoie la config couleur au backend.

## 4. Logique du Module "Fan Curves" (Interpolation)

Le hardware est stupide : il accepte 8 points hexadécimaux bruts (ex: `30°C=0%`, `40°C=10%`). L'utilisateur veut de la fluidité.

* **Le problème mathématique :** L'utilisateur dessine une courbe complexe (Bézier).
* **L'Algorithme de Backend :**
1. L'UI envoie les points de contrôle de la courbe de Bézier.
2. Le Backend Rust doit "discrétiser" cette courbe : il échantillonne la courbe mathématique aux intervalles fixes acceptés par le firmware (les 8 points fixes du BIOS ASUS).
3. Il applique ensuite ces 8 points via `asusctl`.


* **Sécurité :** Le backend doit implémenter un "Sanity Check" (ex: interdire 0% de ventilation à 90°C) avant d'envoyer au BIOS pour ne pas griller la machine.

## 5. Extensibilité & Modularité (Plugin System)

Pour respecter ta demande de "code modulaire" :

* **Architecture "Trait-based" en Rust :** Créer un Trait `FeatureModule` :
```rust
trait FeatureModule {
    fn init(&self);
    fn get_status(&self) -> JsonValue;
    fn execute_command(&self, cmd: &str, payload: JsonValue) -> Result<...>;
}

```


Chaque fonctionnalité (Lighting, Fan, Power) est une `struct` qui implémente ce Trait. Le `main.rs` itère simplement sur une liste de modules chargés.
* **Frontend Lazy Loading :** Utiliser `React.lazy` ou l'équivalent. Chaque onglet est un bundle séparé. Si je n'ouvre jamais l'onglet "Macros", le code JS de gestion des macros n'est pas chargé/exécuté.

## 6. Persistance (Fichiers de Config)

* Format : **TOML** (Tom's Obvious, Minimal Language). C'est le standard en Rust, plus lisible que JSON pour les humains.
* Emplacement : `$XDG_CONFIG_HOME/zcd/config.toml` (standard Arch Linux).
* Logique : Au démarrage, le Daemon lit le TOML. S'il n'existe pas, il génère un défaut basé sur les valeurs actuelles lues du hardware (Hardware  Config et non l'inverse au premier boot).

---
. Persistance (Fichiers de Config)

* Format : **TOML** (Tom's Obvious, Minimal Language). C'est le standard en Rust, plus lisible que JSON pour les humains.
* Emplacement : `$XDG_CONFIG_HOME/zcd/config.toml` (standard Arch Linux).
* Logique : Au démarrage, le Daemon lit le TOML. S'il n'existe pas, il génère un défaut basé sur les valeurs actuelles lues du hardware (Hardware  Config et non l'inverse au premier boot).

---

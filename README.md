# Zephyrus Control Deck (ZCD)

Application de contrôle pour PC portables ASUS ROG (compatible Linux via `asusctl`).

## État du Projet
- **Backend (Rust)** : Connecté au daemon système `asusd` via DBus. Intègre la gestion des Ventilateurs, du Slash Lighting, et d'Aura (Clavier).
- **Frontend (Tauri/React)** : Interface utilisateur graphiques pour piloter les ventilateurs et l'éclairage.

## 1. Prérequis

### Paquets Système
Assurez-vous d'avoir les dépendances de Tauri (WebKit2GTK, etc.) installées.

### Service asusd
Ce projet dépend de à `xyz.ljones.Asusd`. Le service doit être actif :
```bash
sudo systemctl start asusd
```

## 2. Démarrage Rapide

Le projet utilise **PNPM** et **Cargo**.

1. **Installer les dépendances Frontend :**
   ```bash
   cd ui
   pnpm install
   ```

2. **Lancer l'application :**
   ```bash
   # Depuis le dossier 'ui'
   pnpm tauri dev
   ```

## 3. Fonctionnalités (DBus Intégré)
L'application communique maintenant en temps réel avec votre matériel (si supporté par `asusd`) :

* **Dashboard** :
    * Température CPU réelle (lecture depuis `/sys/class/thermal/thermal_zone0`).
    * Gestion des modes de performance (Silent/Performance/Turbo) via .

* **Ventilation** :
    * Application de courbes personnalisées via .

* **Éclairage Slash / AniMe Matrix** :
    * Activation/Désactivation.
    * Réglage de la luminosité et du *Slash Mode* (Static, Bounce, etc.).

* **Clavier (Aura)** :
    * Choix du mode (Static, Breathe, Rainbow, etc.).
    * Changement de couleur (pour les modes compatibles comme Static/Breathe).
    * Sélection de la vitesse (Speed::Med par défaut).

## 4. Troubleshooting
Si les contrôles ne répondent pas :
1. Vérifiez que Starting asusd daemon...
[INFO  asusd]        daemon v6.2.0
[INFO  asusd]     rog-anime v6.2.0
[INFO  asusd]     rog-slash v6.2.0
[INFO  asusd]      rog-aura v6.2.0
[INFO  asusd]  rog-profiles v6.2.0
[INFO  asusd] rog-platform v6.2.0
[INFO  asusd] Product family: ROG Zephyrus G14
[INFO  asusd] Board name: GA403WM
[INFO  tracing::span] perform;
[INFO  tracing::span] authenticate;
[INFO  zbus::connection::handshake::common] write_command; command=Auth(Some(External), Some([49, 48, 48, 48]))
[INFO  zbus::connection::handshake::common] write_commands; commands=[Auth(Some(External), Some([49, 48, 48, 48]))] extra_bytes=None
[INFO  tracing::span] read_command;
[INFO  zbus::connection::handshake::common] read_commands; n_commands=1
[INFO  tracing::span] send_secondary_commands;
[INFO  zbus::connection::handshake::common] write_commands; commands=[NegotiateUnixFD, Begin] extra_bytes=Some([108, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 109, 0, 0, 0, 1, 1, 111, 0, 21, 0, 0, 0, 47, 111, 114, 103, 47, 102, 114, 101, 101, 100, 101, 115, 107, 116, 111, 112, 47, 68, 66, 117, 115, 0, 0, 0, 2, 1, 115, 0, 20, 0, 0, 0, 111, 114, 103, 46, 102, 114, 101, 101, 100, 101, 115, 107, 116, 111, 112, 46, 68, 66, 117, 115, 0, 0, 0, 0, 3, 1, 115, 0, 5, 0, 0, 0, 72, 101, 108, 108, 111, 0, 0, 0, 6, 1, 115, 0, 20, 0, 0, 0, 111, 114, 103, 46, 102, 114, 101, 101, 100, 101, 115, 107, 116, 111, 112, 46, 68, 66, 117, 115, 0, 0, 0, 0])
[INFO  zbus::connection::handshake::client] receive_secondary_responses; expected_n_responses=1
[INFO  zbus::connection::handshake::common] read_commands; n_commands=1
[INFO  zbus::connection] start_object_server; started_event=None
[INFO  tracing::span] obj_server_task;
[INFO  tracing::span] socket reader;
[INFO  tracing::span] read_socket;
[INFO  tracing::span] read_socket; tourne (● asusd.service - ASUS Notebook Control
     Loaded: loaded (/usr/lib/systemd/system/asusd.service; static)
     Active: active (running) since Tue 2026-01-20 23:59:34 CET; 43min ago
 Invocation: f4f36d263bc541788c7ed2548d145846
    Process: 1203 ExecStartPre=/bin/sleep 1 (code=exited, status=0/SUCCESS)
   Main PID: 1344 (asusd)
      Tasks: 53 (limit: 37262)
     Memory: 12.4M (peak: 14.5M)
        CPU: 908ms
     CGroup: /system.slice/asusd.service
             └─1344 /usr/bin/asusd

Jan 21 00:35:39 jundo-g14 asusd[1344]: [ERROR rog_platform::asus_armoury] Invalid firmware attribute: kbd_leds_shutdown
Jan 21 00:35:39 jundo-g14 asusd[1344]: [ERROR rog_platform::asus_armoury] Invalid firmware attribute: kbd_leds_awake
Jan 21 00:35:39 jundo-g14 asusd[1344]: [ERROR rog_platform::asus_armoury] Invalid firmware attribute: kbd_leds_awake
Jan 21 00:35:39 jundo-g14 asusd[1344]: [ERROR rog_platform::asus_armoury] Invalid firmware attribute: kbd_leds_sleep
Jan 21 00:35:39 jundo-g14 asusd[1344]: [ERROR rog_platform::asus_armoury] Invalid firmware attribute: kbd_leds_sleep
Jan 21 00:35:39 jundo-g14 asusd[1344]: [ERROR asusd::asus_armoury] Failed to emit updated limits for attribute 'ppt_pl2_sppt': Zbus(FDO(Failed("Could not read current value")))
Jan 21 00:35:39 jundo-g14 asusd[1344]: [ERROR asusd::ctrl_platform] Failed to emit armoury updates after profile change: Zbus(FDO(Failed("Could not read current value")))
Jan 21 00:35:39 jundo-g14 asusd[1344]: [DEBUG rog_profiles] write_profile_curve_to_platform: writing profile:(quiet), CurveData { fan: CPU, pwm: [2, 15, 20, 33, 45, 56, 81, 81], temp: [43, 68, 70, 72, 74, 76, 78, 255], enabled: false }
Jan 21 00:35:39 jundo-g14 asusd[1344]: [DEBUG rog_profiles] write_profile_curve_to_platform: writing profile:(quiet), CurveData { fan: GPU, pwm: [2, 15, 20, 33, 45, 56, 81, 81], temp: [43, 67, 68, 70, 70, 70, 70, 255], enabled: false }
Jan 21 00:35:39 jundo-g14 asusd[1344]: [DEBUG rog_profiles] write_profile_curve_to_platform: writing profile:(quiet), CurveData { fan: MID, pwm: [2, 2, 40, 40, 71, 89, 119, 119], temp: [43, 68, 70, 72, 74, 76, 78, 255], enabled: false }).
2. Lancez l'application dans un terminal pour voir les logs .

#!/bin/bash
echo "Installing ASUS ZCD Udev Rules..."

# Check root
if [ "$EUID" -ne 0 ]; then
  echo "Please run as root"
  exit
fi

FILE="/etc/udev/rules.d/99-asus-zcd.rules"

cat > $FILE <<EOF
# ASUS N-Key Keyboard
SUBSYSTEM=="usb", ATTR{idVendor}=="0b05", ATTR{idProduct}=="19b6", MODE="0666"

# Generic ASUS HID (Aura)
SUBSYSTEM=="hidraw", ATTRS{idVendor}=="0b05", MODE="0666"

# ASUS WMI Controls (Fan/Platform) - Note: This usually requires kernel patch or specialized group permissions
# For now, we assume user is in 'input' or 'video' for some nodes, but ACPI nodes need specific handling.
# This rule is a placeholder for the platform driver nodes if they expose chardevs.
# KERNEL=="asus-nb-wmi", GROUP="users", MODE="0666"
EOF

udevadm control --reload-rules
udevadm trigger

echo "Rules installed. Please replug your device or reboot."

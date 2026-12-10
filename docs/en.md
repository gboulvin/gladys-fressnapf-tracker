# Fressnapf Tracker

Fressnapf GPS pet trackers: location and battery. The integration reads your trackers from the Fressnapf cloud (internet access required) and publishes them as Gladys devices.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Fressnapf Tracker** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Add your trackers in the Fressnapf app first, with your Fressnapf Tracker account. Then, in the **Configuration** tab:

1. Type the phone number of your Fressnapf account (international format, e.g. `+33612345678`) and click **Request an SMS code**.
2. Type the code you received by SMS and click **Verify the SMS code**.
3. Optionally set the **refresh interval** (60 to 3600 seconds, 300 by default).

The login is kept inside the integration container (`/data`): you do not have to log in again after a restart.

## Usage

Open the **Discovery** tab: each tracker shows up as a device you can add. Its features are:

- **Battery** (%) and **Charging**;
- **Position**: latitude and longitude as text (`48.85, 2.35`);
- **Flashlight** and **Sleep mode** (only for trackers that support them): switches you can control. The flashlight only works while the tracker was seen recently.

The cloud is read at the chosen interval; a tracker is never read more than once every 10 seconds.

## Scenes and dashboards

**Triggers**

- **Tracker battery low**: the battery dropped to 20 % or less (once per drop). Variables: tracker name, battery.
- **Tracker charging changed**: the tracker was put on its charger or taken off. Filter on the new state; variables: tracker name, battery, state.

**Actions**

- **Refresh the trackers**: reads all the trackers now. Output: number of trackers refreshed.
- **Tracker flashlight**: turns the flashlight of a tracker on or off.
- **Tracker sleep mode**: turns the sleep mode on or off to save battery.

**Widget**

- **Pet trackers**: battery tiles (live), charging and "seen recently" status of each tracker, and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-fressnapf-tracker/issues).

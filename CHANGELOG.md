# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-10

### Added

- First version of the Fressnapf Tracker integration: SMS login to the Fressnapf cloud, one device per tracker (battery, charging, position, flashlight, sleep mode).
- Scene triggers "Tracker battery low" and "Tracker charging changed", scene actions to refresh the trackers and to switch the flashlight and the sleep mode, and the "Pet trackers" dashboard widget.
- Manifest texts and documentation in English, French, German and Spanish.

### Changed

- Updated the Gladys integration SDK check: `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The template demo code (weather station, plug, light, switch, motion sensor, camera, Open-Meteo).

[Unreleased]: https://github.com/gboulvin/gladys-fressnapf-tracker/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-fressnapf-tracker/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-fressnapf-tracker/releases/tag/v1.1.0

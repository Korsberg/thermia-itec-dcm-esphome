# V78 field test

22 December 2026 · Testing in progress

## Confirmed

- Startup completed and the gateway received configuration and live operating data.
- Home Assistant recognised all 63 entities used by the operating dashboard.
- The alarm archive loaded from local memory after restart.
- Six alarm-history entries matched the dates and times on the controller display, including reconstructed entries 9 and 10. Several entries were identical, so their order remains unverified. Reconstruction is still experimental.

## Next checks

Compare session recovery after a schedule change with the new diagnostics. Observe a complete hot-water cycle and a defrost cycle. Check memory use after 24 hours.

[Offline tests and candidate features](CHANGELOG.md#v78-frozen-candidate-21-december-2026)

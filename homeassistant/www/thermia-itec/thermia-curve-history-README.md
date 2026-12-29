# Thermia heat curve history card

This read-only Home Assistant custom card compares heating setpoint, supply and room temperature against outdoor temperature over the last seven days. It excludes samples when hot water or defrost is active. The supply setpoint is a candidate value; the chart is an aid to investigation, not a confirmed heating curve.

## Installation

1. Copy `thermia-curve-history.js` to `/config/www/thermia/thermia-curve-history.js`.
2. In Home Assistant, add `/local/thermia/thermia-curve-history.js?v=1` as a dashboard resource of type JavaScript module.
3. Add a manual dashboard card:

```yaml
type: custom:thermia-curve-history
```

The current card uses the author's Home Assistant entity IDs directly. Before use, edit the `ids` array in the file to match the entities on your installation, including the two binary sensors with a different prefix. The card requires Home Assistant history and recorder statistics for its source entities. Reload the dashboard after adding or changing the resource; increment its `?v=` number if your browser has cached an older version.

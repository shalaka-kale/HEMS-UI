/**
 * devices-config.js
 * ─────────────────────────────────────────────────────────
 * Static definition of every device the HEMS knows about.
 *
 * Each entry describes the device's identity and how the
 * simulator should behave when no real data is available.
 *
 * Fields:
 *   id        — unique key used to match WebSocket data
 *   name      — human-readable label shown in the UI
 *   icon      — emoji displayed on the device card
 *   baseW     — typical wattage (negative = generation, e.g. solar)
 *   onProb    — base probability of being ON (0–1)
 *   category  — used for grouping / future filtering
 */

const DEVICES_CONFIG = [
  { id: 'heatpump',    name: 'Heat Pump',       icon: '🌡️', baseW:  1800, onProb: 0.80, category: 'heating'       },
  { id: 'washer',      name: 'Washing Machine',  icon: '🫧', baseW:  1200, onProb: 0.25, category: 'appliance'     },
  { id: 'ev',          name: 'EV Charger',       icon: '🚗', baseW:  7200, onProb: 0.20, category: 'ev'            },
  { id: 'dishwasher',  name: 'Dishwasher',       icon: '🍽️', baseW:   900, onProb: 0.15, category: 'appliance'     },
  { id: 'oven',        name: 'Oven',             icon: '🍳', baseW:  2000, onProb: 0.10, category: 'appliance'     },
  { id: 'fridge',      name: 'Refrigerator',     icon: '🧊', baseW:   120, onProb: 1.00, category: 'appliance'     },
  { id: 'tv',          name: 'Smart TV',         icon: '📺', baseW:    80, onProb: 0.60, category: 'entertainment' },
  { id: 'pc',          name: 'Desktop PC',       icon: '🖥️', baseW:   350, onProb: 0.50, category: 'office'        },
  { id: 'lights',      name: 'Lighting',         icon: '💡', baseW:    60, onProb: 0.90, category: 'lighting'      },
  { id: 'router',      name: 'Router / NAS',     icon: '📡', baseW:    25, onProb: 1.00, category: 'network'       },
  { id: 'dryer',       name: 'Tumble Dryer',     icon: '🌀', baseW:  2000, onProb: 0.10, category: 'appliance'     },
  { id: 'solar',       name: 'Solar Panels',     icon: '☀️', baseW: -2400, onProb: 0.70, category: 'generation'    },
];

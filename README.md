# FloodCommand

A flood rescue demo for Pakistan. It reads distress messages in Roman Urdu or English, scores how urgent they are, places them on a map and picks a nearby NGO with free capacity.

The NGO list, phone numbers and message reading are demo data and simple rules, so it is not ready for real emergencies.

## Run it

```bash
cd floodcommand-demo/backend
pip install -r requirements.txt
python main.py                      # http://localhost:8000

cd ../frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev    # http://localhost:3000
```

Optional settings:

| Setting | Where | Use |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | frontend | Backend address (defaults to the hosted one) |
| `NEXT_PUBLIC_DEMO_PHONE` | frontend | Your own number, to get the demo's WhatsApp replies |
| `TWILIO_ACCOUNTS` | backend | `SID\|TOKEN\|SENDER`, comma-separated, to really send replies |

## Test it

```bash
cd floodcommand-demo/backend
pip install pytest httpx
pytest
```

## Folders

- `floodcommand-demo/backend`: FastAPI, SQLite and WebSocket
- `floodcommand-demo/frontend`: Next.js dashboard with a Leaflet map
- `floodcommand-demo/offline-alerts`: alerts over a local network or Bluetooth

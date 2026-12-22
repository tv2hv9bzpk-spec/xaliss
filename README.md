# Xaliss — Frontend + NestJS starter

Starter technique V1 pour développer Xaliss. Il contient :
- `frontend/` : React Native + Expo + TypeScript
- `backend/` : NestJS + TypeScript + validation + Swagger
- `supabase/README.md` : état de la base

## Prérequis
Node.js 22.13+ ou 24, npm, Expo Go sur iPhone, un projet Supabase existant.

## 1. Frontend
```bash
cd frontend
npm install
npx expo start
```
Scanne le QR code avec Expo Go. Copie `.env.example` vers `.env`. Sur un téléphone, `EXPO_PUBLIC_API_URL` doit contenir l'adresse IP locale de l'ordinateur, pas `localhost`.

## 2. Backend
```bash
cd backend
npm install
cp .env.example .env
npm run start:dev
```
Swagger : `http://localhost:3000/docs`

## 3. Configuration
- Ne mets jamais `SUPABASE_SERVICE_ROLE_KEY` dans le frontend.
- Le frontend utilise uniquement la clé publique/anon.
- Le backend valide les tokens Supabase côté serveur.
- Les opérations de portefeuille doivent être atomiques côté serveur (transaction SQL/RPC), jamais calculées par le client.
- La clé `SUPABASE_SERVICE_ROLE_KEY` se copie depuis le tableau de bord Supabase dans `backend/.env` uniquement.

## API (préfixe `/api/v1`, jeton Bearer sauf `health`)
| Méthode | Route | Rôle |
|---|---|---|
| GET | /health | état du service |
| GET | /wallet/me | soldes |
| GET | /wallet/transactions | 50 dernières opérations |
| GET | /wallet/corridors | trajets ouverts |
| GET, POST | /wallet/beneficiaries | lister, ajouter |
| DELETE | /wallet/beneficiaries/:id | supprimer |
| POST | /wallet/transfers/quote | devis (5 minutes) |
| POST | /wallet/transfers | transfert simulé, en-tête `Idempotency-Key` |

## Tests
`cd backend && npm test` (8 tests HTTP, Supabase simulé).

Ce starter n'est pas une passerelle de paiement et ne rend pas l'application autorisée à opérer comme établissement financier. Les prestataires, licences, KYC/AML et règles des pays doivent être validés avant lancement réel.

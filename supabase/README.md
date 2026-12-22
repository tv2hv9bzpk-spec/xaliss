# Base Supabase « Xaliss-core »

Les migrations sont enregistrées dans le projet Supabase (01 à 13). `supabase db pull` permet de les rapatrier.

- 09 : portefeuilles créés à l'inscription
- 10 : devis et transferts simulés (`create_transfer_quote`, `execute_simulated_transfer`)
- 11 : simulation limitée aux prestataires marqués simulés
- 12 : correction des devises sans décimales (XOF)
- 13 : droits du serveur sur les bénéficiaires

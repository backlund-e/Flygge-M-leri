# Flygge Måleri

Hemsida med adminsida. Bilder och texter sparas i Netlify Blobs, så det behövs ingen databas.

## Så publiceras sidan

Netlify-projektet `flygge-maleri` hämtar koden från `main`. Varje push dit publicerar en ny version.

Engångsinställningar i Netlify:

1. Lägg till miljövariabeln `FLYGGE_LOGIN` med ett lösenord på minst 10 tecken. Det är startlösenordet.
2. Koppla repot under **Project configuration** → **Developer settings** → **Continuous deployment** och välj grenen `main`. Övriga inställningar läses från `netlify.toml`.
3. Ändras lösenordet i Netlify krävs en ny deploy.
4. Öppna sidan i ett privat fönster för att se att alla kommer åt den. Nya projekt kan vara privata från början.

## Första gången

1. Gå till `din-adress/admin` och logga in.
2. Kontrollera uppgifterna under **Kontakt**. Tomma fält visas inte på hemsidan.
3. Ladda upp bilder under **Bilder**. Galleriet syns först när det finns minst en bild.
4. Byt lösenord under **Konto**.

På mobilen: öppna `/admin` och välj "Lägg till på hemskärmen", så blir det som en app.

## Glömt lösenord

Byt värdet på `FLYGGE_LOGIN` i Netlify och kör en ny deploy. Då gäller det nya lösenordet och alla gamla inloggningar slutar fungera.

## Bra att veta

- Repot är publikt, eftersom Netlifys gratisplan bara tillåter en bidragsgivare i privata repon. Lägg aldrig lösenord eller andra hemligheter i koden.
- Ändringar i admin kräver ingen ny deploy.
- Ändringar som du själv gör i koden publiceras när du pushar. De rör inte bilder och texter som redan är sparade.
- Borttagna bilder raderas helt vid en inloggning när de är äldre än ett dygn. Fram till dess går det att ångra.
- Adminsidan låses i en kvart efter åtta felaktiga lösenord från samma adress.
- Besökare får inga kakor. Den enda kakan är inloggningen.

## Filer

| Fil | Gör |
| --- | --- |
| `netlify/functions/api.mjs` | Inloggning, sparning och bilder |
| `public/js/content.js` | Innehållets form och starttexterna |
| `public/js/site.js` | Bygger hemsidan |
| `public/js/admin.js` | Adminsidan |
| `public/js/art.js` | Det tecknade huset |
| `public/style.css` | All stil |

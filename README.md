# CyberShield Dashboard

Plataforma profesional de inteligencia de amenazas cibernéticas. Permite analizar correos filtrados, URLs maliciosas, reputación de IPs y ver un dashboard de amenazas en tiempo real.

---

## APIs Requeridas

La aplicación funciona en **modo demo** sin ninguna clave API. Para habilitar datos reales, debes configurar las siguientes claves en la pestaña **Secrets** de Replit:

### 1. VirusTotal API Key
- **Variable:** `VIRUSTOTAL_API_KEY`
- **Uso:** Análisis de URLs y reputación de IPs
- **Cómo obtenerla:** [https://www.virustotal.com/gui/my-apikey](https://www.virustotal.com/gui/my-apikey)
- **Plan gratuito:** Sí (4 consultas/minuto, 500/día)
- **Estado:** FALTANTE — sin esta clave, el análisis de URLs usa datos simulados

### 2. Have I Been Pwned API Key
- **Variable:** `HIBP_API_KEY`
- **Uso:** Verificación de correos electrónicos en filtraciones de datos
- **Cómo obtenerla:** [https://haveibeenpwned.com/API/Key](https://haveibeenpwned.com/API/Key)
- **Plan gratuito:** No — cuesta ~$3.50 USD/mes
- **Estado:** FALTANTE — sin esta clave, el verificador de correos usa datos simulados

### 3. AbuseIPDB API Key
- **Variable:** `ABUSEIPDB_API_KEY`
- **Uso:** Puntuación de abuso y reputación de direcciones IP
- **Cómo obtenerla:** [https://www.abuseipdb.com/api](https://www.abuseipdb.com/api)
- **Plan gratuito:** Sí (1,000 consultas/día)
- **Estado:** FALTANTE — sin esta clave, la puntuación de abuso usa datos simulados

### 4. IPInfo Token
- **Variable:** `IPINFO_TOKEN`
- **Uso:** Geolocalización, ISP y datos ASN de direcciones IP
- **Cómo obtenerlo:** [https://ipinfo.io/account/token](https://ipinfo.io/account/token)
- **Plan gratuito:** Sí (50,000 consultas/mes)
- **Estado:** FALTANTE — sin este token, la geolocalización usa datos simulados

---

## Resumen de Estado

| API              | Variable              | Gratuita | Estado    |
|------------------|-----------------------|----------|-----------|
| VirusTotal       | `VIRUSTOTAL_API_KEY`  | Sí       | Faltante  |
| Have I Been Pwned| `HIBP_API_KEY`        | No       | Faltante  |
| AbuseIPDB        | `ABUSEIPDB_API_KEY`   | Sí       | Faltante  |
| IPInfo           | `IPINFO_TOKEN`        | Sí       | Faltante  |

---

## Cómo configurar las claves

1. Abre la pestaña **Secrets** en Replit (icono de candado en el panel lateral)
2. Agrega cada variable con su nombre exacto y el valor de tu clave
3. Reinicia el servidor API para aplicar los cambios

---

## Modo Demo

Sin claves API, la aplicación genera respuestas simuladas realistas para que puedas explorar todas las funciones:

- **Verificador de correos:** Alterna entre correos comprometidos y seguros según la longitud del correo
- **Analizador de URLs:** Devuelve resultados seguros, sospechosos o peligrosos según la URL
- **Consulta de IP:** Devuelve ubicaciones y puntuaciones de abuso variadas
- **Dashboard:** Muestra estadísticas basadas en el historial de consultas almacenado

---

## Ejecutar localmente

```bash
# Instalar dependencias
pnpm install

# Iniciar el servidor API (puerto 8080)
pnpm --filter @workspace/api-server run dev

# Iniciar el frontend (puerto 19380)
pnpm --filter @workspace/cybershield run dev
```

## Stack tecnológico

- **Frontend:** React + Vite + Tailwind CSS + shadcn/ui + Recharts
- **Backend:** Node.js + Express 5
- **Base de datos:** PostgreSQL + Drizzle ORM
- **Validación:** Zod
- **Tipado API:** OpenAPI + Orval (codegen)

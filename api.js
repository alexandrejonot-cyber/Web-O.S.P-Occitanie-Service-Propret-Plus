// api.js

const LAT_OSP = 43.60446;
const LON_OSP = 1.44594;

export async function fetchEligibiliteDistance(rue, ville) {
    const adresseComplete = `${rue},${ville}`;
    const geocodeUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(adresseComplete)}`;
    
    try {
        const response = await fetch(geocodeUrl);
        const data = await response.json();

        if (!data || data.length === 0) return { error: 'Adresse introuvable. Vérifiez la saisie.' };

        const latClient = parseFloat(data[0].lat);
        const lonClient = parseFloat(data[0].lon);

        const R = 6371; 
        const dLat = (latClient - LAT_OSP) * Math.PI / 180;
        const dLon = (lonClient - LON_OSP) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                  Math.cos(LAT_OSP * Math.PI / 180) * Math.cos(latClient * Math.PI / 180) *
                  Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        
        const distanceAllerSimple = Math.round((R * c * 1.3) * 10) / 10;
        const distanceAllerRetour = Math.round((distanceAllerSimple * 2) * 10) / 10;

        return { success: true, distanceAR: distanceAllerRetour };
    } catch (err) {
        return { error: 'Service de calcul temporairement indisponible.' };
    }
}

export async function sendToGoogle(payload) {
    const GOOGLE_API_URL = "https://script.google.com/macros/s/AKfycbwgsHmaXX1a33a2lY4IenMp83_BSBpLw88u5uPkPMBQC7iXQG5QLn5w-IYl9uR0EQ4/exec";
    return fetch(GOOGLE_API_URL, { 
        method: 'POST', 
        headers: { "Content-Type": "text/plain;charset=utf-8" }, 
        body: JSON.stringify(payload) 
    });
}

export async function sendEmailJS(params) {
    // Nécessite que emailjs soit chargé dans index.html
    return emailjs.send('service_wfrbr4e', 'template_oncrl1l', params);
}
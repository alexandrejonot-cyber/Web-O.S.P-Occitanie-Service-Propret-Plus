// main.js
import { setFraisDeplacement, getState } from './store.js';
import { calculatePriceEngine } from './calculator.js';
import { fetchEligibiliteDistance } from './api.js';
import { updateTotalPriceDisplay, displayDistanceMessage, toggleModal } from './ui.js';

function refreshPricing() {
    const priceData = calculatePriceEngine();
    updateTotalPriceDisplay(priceData);
}

document.addEventListener('DOMContentLoaded', () => {
    // 1. Calcul d'éligibilité kilométrique (formulaire de devis)
    const btnCalcDist = document.querySelector('.btn-calc-distance');
    if (btnCalcDist) {
        btnCalcDist.addEventListener('click', async () => {
            const rue = document.getElementById('inputAdresseRue')?.value.trim();
            const ville = document.getElementById('inputAdresseVille')?.value.trim();
            
            if (!rue || !ville) {
                displayDistanceMessage('error', '⚠️ Veuillez renseigner votre rue et votre ville/code postal.');
                return;
            }

            displayDistanceMessage('', '⏳ Calcul du trajet en cours...');
            
            const resultat = await fetchEligibiliteDistance(rue, ville);
            
            if (resultat.error) {
                displayDistanceMessage('error', `❌ ${resultat.error}`);
                return;
            }

            const distAR = resultat.distanceAR;
            if (distAR <= 30) {
                displayDistanceMessage('success', `✅ <strong>Agglomération !</strong> (Dist. A/R : ${distAR} km).<br>🎉 Déplacement 100% GRATUIT.`);
                setFraisDeplacement(0, 0);
            } else {
                const surcout = Math.round(((distAR - 30) * 0.50) * 100) / 100;
                displayDistanceMessage('warning', `📍 Hors Agglomération (${distAR} km).<br>Frais : +${surcout.toFixed(2)} € (Sauf si estimation > 150 €).`);
                setFraisDeplacement(surcout, surcout);
            }
            
            refreshPricing();
        });
    }

    // 2. Écouteur global pour recalculer les prix
    document.addEventListener('input', (e) => {
        if (e.target.tagName === 'INPUT' && e.target.type === 'number') {
            refreshPricing();
        }
    });

    // 3. ANIMATIONS AU DÉFILEMENT (Fait réapparaître le site)
    const animationObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => { 
            if (entry.isIntersecting) entry.target.classList.add('visible'); 
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.scroll-animate').forEach(section => { 
        animationObserver.observe(section); 
    });

    // 4. Initialisation
    console.log("🚀 OSP+ Architecture Modulaire Chargée !");
    refreshPricing();
});

// ---------------------------------------------------------
// EXPORT DES FONCTIONS GLOBALES (Pour les onclick du HTML)
// ---------------------------------------------------------
window.refreshPricing = refreshPricing;

// Gestion des fenêtres modales (Client, B2B, Carte de visite)
window.openCarteModal = () => toggleModal('carteModal', true);
window.closeCarteModal = () => toggleModal('carteModal', false);
window.openClientModal = () => toggleModal('clientModal', true);
window.closeClientModal = () => toggleModal('clientModal', false);
window.openB2bModal = () => toggleModal('b2bModal', true);
window.closeB2bModal = () => toggleModal('b2bModal', false);

// ---------------------------------------------------------
// NOUVEAU : GESTION DU FLYER RECTO / VERSO
// ---------------------------------------------------------
window.openFlyerModal = () => toggleModal('flyerModal', true);
window.closeFlyerModal = () => toggleModal('flyerModal', false);

window.toggleFlipFlyer = () => {
    const flyer = document.querySelector('#flyerModal .flip-card');
    if (flyer) flyer.classList.toggle('flipped');
};

window.downloadFlyer = () => {
    // Téléchargement du Recto
    let linkA = document.createElement('a'); 
    linkA.href = 'flyer-a.jpg'; 
    linkA.download = 'OSP_Plus_Flyer_Recto.jpg'; 
    document.body.appendChild(linkA); 
    linkA.click(); 
    document.body.removeChild(linkA);
    
    // Téléchargement du Verso après 0.5s
    setTimeout(() => { 
        let linkB = document.createElement('a'); 
        linkB.href = 'flyer-b.jpg'; 
        linkB.download = 'OSP_Plus_Flyer_Verso.jpg'; 
        document.body.appendChild(linkB); 
        linkB.click(); 
        document.body.removeChild(linkB); 
    }, 500);
};

window.printFlyer = () => {
    let printWindow = window.open('', '_blank');
    if (printWindow) {
        printWindow.document.write(`
            <html>
                <head>
                    <title>Imprimer - Flyer O.S.P+</title>
                    <style>
                        body { text-align: center; font-family: sans-serif; padding: 20px; } 
                        img { max-width: 100%; width: 450px; margin-bottom: 20px; border: 1px solid #ccc; border-radius: 8px; } 
                        p { color: #1a3c6c; font-weight: bold; }
                    </style>
                </head>
                <body>
                    <p>Découpez le long des bords :</p>
                    <img src="flyer-a.jpg" alt="Flyer Recto"><br>
                    <img src="flyer-b.jpg" alt="Flyer Verso">
                </body>
            </html>
        `);
        printWindow.document.close(); 
        printWindow.focus();
        setTimeout(() => { 
            printWindow.print(); 
            printWindow.close(); 
        }, 500);
    }
};

// ---------------------------------------------------------
// Bouton Rapide d'éligibilité (Bandeau bleu)
// ---------------------------------------------------------
window.testerEligibiliteRapide = async () => {
    const ville = prompt("📍 Entrez votre ville ou code postal (ex: Balma, 31200...) :");
    if (!ville) return;

    const resultat = await fetchEligibiliteDistance("", ville); 
    
    if (resultat.error) {
        alert("❌ Ville introuvable. Essayez avec un code postal complet.");
        return;
    }

    const distAR = resultat.distanceAR;
    if (distAR <= 30) {
        alert(`✅ BONNE NOUVELLE !\n\nVotre ville (${ville}) est dans notre zone (Dist A/R:${distAR} km).\nLe déplacement sera 100% OFFERT !`);
    } else {
        const surcout = Math.round(((distAR - 30) * 0.50) * 100) / 100;
        alert(`📍 HORS AGGLOMÉRATION\n\nDistance A/R estimée : ${distAR} km.\nFrais de route prévus : +${surcout.toFixed(2)} €.\n\n🎁 ASTUCE : Ces frais seront TOTALEMENT OFFERTS si votre estimation de nettoyage dépasse 150 € !`);
    }
};
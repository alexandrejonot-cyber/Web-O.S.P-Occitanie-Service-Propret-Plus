// main.js (harmonisé sans doublons)
import { setFraisDeplacement } from './store.js';
import { calculatePriceEngine } from './calculator.js';
import { fetchEligibiliteDistance } from './api.js';
import { updateTotalPriceDisplay, displayDistanceMessage, toggleModal } from './ui.js';

const DISTANCE_AGGLO_AR = 30;
const DISTANCE_PERIPHERIE_AR = 60;
const FORFAIT_PERIPHERIE = 25.00;
const SEUIL_OFFERT_PERIPHERIE = 250.00;

function refreshPricing() {
    const priceData = calculatePriceEngine();
    updateTotalPriceDisplay(priceData);
}

document.addEventListener('DOMContentLoaded', () => {
    const btnCalcDist = document.querySelector('.btn-calc-distance');
    if (btnCalcDist && !window.__ospScriptLoaded) {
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
            if (distAR <= DISTANCE_AGGLO_AR) {
                displayDistanceMessage('success', `✅ <strong>Agglomération !</strong> (Dist. A/R : ${distAR} km).<br>🎉 Déplacement 100% GRATUIT.`);
                setFraisDeplacement(0, 0);
            } else if (distAR <= DISTANCE_PERIPHERIE_AR) {
                displayDistanceMessage(
                    'warning',
                    `📍 <strong>Périphérie proche</strong> (${distAR} km A/R).<br>Forfait : <strong>${FORFAIT_PERIPHERIE.toFixed(2)} €</strong> (offert dès ${SEUIL_OFFERT_PERIPHERIE} € de prestation).`
                );
                setFraisDeplacement(FORFAIT_PERIPHERIE, FORFAIT_PERIPHERIE);
            } else {
                displayDistanceMessage(
                    'error',
                    `⚠️ <strong>Hors secteur standard</strong> (${distAR} km A/R).<br>Déplacement à chiffrer sur devis.`
                );
                setFraisDeplacement(0, 0);
            }

            refreshPricing();
        });
    }

    document.addEventListener('input', (e) => {
        if (e.target.tagName === 'INPUT' && e.target.type === 'number') {
            refreshPricing();
        }
    });

    const animationObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) entry.target.classList.add('visible');
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.scroll-animate').forEach((section) => {
        animationObserver.observe(section);
    });

    refreshPricing();
});

window.refreshPricing = refreshPricing;
window.toggleModal = toggleModal;

// calculator.js
import { getState, setTotals } from './store.js';

export const TAUX_HORAIRE_BUREAUX = 35.00;
export const SEUIL_FRAIS_ROUTE_OFFERTS = 150.00;

export const HEAVY_OPTIONAL_TASKS = {
    'Nettoyage frigo': 10,
    'Nettoyage micro-ondes': 5,
    'Nettoyage machines à café': 5,
    'Nettoyage vitrages intérieurs': 5
};

export function formatMinutesToHours(mins) {
    const totalMins = Math.round(mins);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    if (h === 0) return `${m} min`;
    return `${h}h${String(m).padStart(2, '0')}`;
}

// Grille tarifaire modulée par type de pièce sur base 35,00 €/h (paliers de 0,6 min/m² = 0,35 €/m²)
export function getRoomM2RateInfo(type) {
    const TAUX_H = TAUX_HORAIRE_BUREAUX;

    const standardM2Map = {
        'WC individuel': 3, 'Salle de bain': 6, 'Sanitaires': 10, 'Douche': 6,
        'Ascenseur principal': 3, 'Ascenseur secondaire': 3,
        'Cuisine': 10, 'Restauration': 25, 'Buanderie': 8, 'Vestiaire': 12,
        'Accueil': 15, 'Salle de repos': 15, 'Salle de sport': 25, 'Véranda': 18,
        'Escalier principal': 10, 'Escalier secondaire': 10,
        'Bureau': 12, 'Salle de réunion': 25, 'Chambre': 12, 'Salon / Séjour': 25, 'Dressing': 8,
        'Couloir': 15, 'Palier': 10, 'Garage': 20, 'Local technique': 10, 'Terrasse': 25, 'Parking': 25,
        'Autre': 15
    };
    const standardM2 = standardM2Map[type] || 15;

    if (['WC individuel', 'Salle de bain', 'Sanitaires', 'Douche', 'Ascenseur principal', 'Ascenseur secondaire'].includes(type)) {
        return { zone: 1, minsPerM2: 3.6, eurPerM2: (3.6 / 60) * TAUX_H, floorMinutes: 12, standardM2 };
    }
    if (['Cuisine', 'Restauration', 'Buanderie', 'Vestiaire'].includes(type)) {
        return { zone: 2, minsPerM2: 2.4, eurPerM2: (2.4 / 60) * TAUX_H, floorMinutes: 0, standardM2 };
    }
    if (['Accueil', 'Salle de repos', 'Salle de sport', 'Véranda', 'Escalier principal', 'Escalier secondaire'].includes(type)) {
        return { zone: 3, minsPerM2: 1.8, eurPerM2: (1.8 / 60) * TAUX_H, floorMinutes: 0, standardM2 };
    }
    if (['Couloir', 'Palier', 'Garage', 'Local technique', 'Terrasse', 'Parking'].includes(type)) {
        return { zone: 5, minsPerM2: 0.6, eurPerM2: (0.6 / 60) * TAUX_H, floorMinutes: 0, standardM2 };
    }
    return { zone: 4, minsPerM2: 1.2, eurPerM2: (1.2 / 60) * TAUX_H, floorMinutes: 0, standardM2 };
}

export function calculatePriceEngine() {
    const state = getState();
    const TAUX_HORAIRE = TAUX_HORAIRE_BUREAUX;
    let total = 0;
    let subTotals = { vitrerie: 0, shampouinage: 0, vehicule: 0, bureaux: 0, sepulture: 0, evenements: 0, chantier: 0 };
    
    // Tarifs fixes
    const pricesFixed = { 
        'can23': 89, 'can45': 139, 'canAng': 159, 'tapis': 49, 'moq': 7, 
        'pack_v': 150, 'siege_ag': 35, 'siege_ad': 35, 'banq_ar': 70, 'coffre_auto': 20,
        'tapis_ag': 10, 'tapis_ad': 10, 'tapis_arg': 10, 'tapis_ard': 10, 'tapis_coffre': 10,
        'sep_simple': 45, 'sep_double': 65, 'sep_caveau': 85, 'sep_columbarium': 25, 'sep_terre': 40,
        'sep_fleurs_art': 15, 'sep_fleurs_vrai': 25, 'sep_pots_acc': 10,
        'sep_sub_4': 69, 'sep_sub_6': 59, 'sep_sub_12': 89, 'sep_sub_24': 119,
        'evt_salle_petite': 149, 'evt_salle_grande': 289
    };

    // Calcul des montants de base
    for (let id in pricesFixed) {
        const qtyInput = document.getElementById('qty_' + id);
        if (qtyInput) {
            let q = parseFloat(qtyInput.value) || 0;
            let cost = q * pricesFixed[id]; 
            
            if (['can23','can45','canAng','tapis','moq'].includes(id)) subTotals.shampouinage += cost;
            else if (id.startsWith('pack_v') || id.startsWith('siege_') || id.startsWith('banq_') || id.startsWith('coffre_') || id.startsWith('tapis_')) subTotals.vehicule += cost;
            else if (id.startsWith('sep_')) subTotals.sepulture += cost;
            else if (id.startsWith('evt_')) subTotals.evenements += cost;
        }
    }

    // Calcul Bureaux, Locaux & Maison (Mode Automatique ou Mode par m² modulé sur 5 zones + Détection Ensemble même étage + 35 €/h + min. 1h00)
    let totalMinutesBureauxBrut = 0;
    let totalM2Bureaux = 0;
    let hasOspConsommables = false;
    let activeRoomsByFloor = {};

    document.querySelectorAll('.structured-room-card').forEach(card => {
        const roomId = card.id.replace('row_', '');
        const type = card.getAttribute('data-roomtype') || 'Autre';
        const mode = card.querySelector(`input[name="calc_mode_${roomId}"]:checked`)?.value || '';
        const consSelect = document.getElementById(`cons_select_${roomId}`);
        if (consSelect && consSelect.value === 'osp') hasOspConsommables = true;

        const rInfo = getRoomM2RateInfo(type);
        let minutesPiece = 0;
        let m2Piece = 0;
        let hasInputEntered = false;

        if (mode === 'm2') {
            const m2 = parseFloat(document.getElementById(`qty_m2_${roomId}`)?.value) || 0;
            if (m2 > 0) {
                hasInputEntered = true;
                m2Piece = m2;
                minutesPiece = m2 * rInfo.minsPerM2;
                if (rInfo.floorMinutes > 0 && minutesPiece < rInfo.floorMinutes) {
                    minutesPiece = rInfo.floorMinutes;
                }
            }
        } else if (mode === 'auto') {
            let tempsMinutes = 0, nbEspaces = 0, nbUnitsForM2 = 0;
            if (type === 'Sanitaires' || type === 'Douche' || type === 'Vestiaire') {
                const h = parseInt(document.getElementById(`qty_h_${roomId}`)?.value) || 0;
                const f = parseInt(document.getElementById(`qty_f_${roomId}`)?.value) || 0;
                const m = parseInt(document.getElementById(`qty_m_${roomId}`)?.value) || 0;
                nbEspaces = h + f + m;
                nbUnitsForM2 = nbEspaces;
                tempsMinutes = 20;
            } else if (type === 'Bureau') {
                nbEspaces = parseInt(document.getElementById(`qty_occ_${roomId}`)?.value) || 0;
                nbUnitsForM2 = nbEspaces;
                tempsMinutes = 20;
            } else if (type === 'Restauration') {
                const esp = parseInt(document.getElementById(`qty_${roomId}`)?.value) || 0;
                const tab = parseInt(document.getElementById(`qty_tables_${roomId}`)?.value) || 0;
                const cha = parseInt(document.getElementById(`qty_chaises_${roomId}`)?.value) || 0;
                if (esp > 0) {
                    tempsMinutes = (15 + (tab * 2) + (cha * 1) + 5) * esp;
                    nbEspaces = 1;
                    nbUnitsForM2 = esp;
                }
            } else {
                nbEspaces = parseInt(document.getElementById(`qty_${roomId}`)?.value) || 0;
                nbUnitsForM2 = nbEspaces;
                if (['Salle de réunion', 'Chambre', 'Salon / Séjour', 'Salle de bain', 'Buanderie', 'Accueil', 'Cuisine', 'Salle de repos', 'Salle de sport', 'Local technique'].includes(type)) tempsMinutes = 20;
                else if (['WC individuel', 'Dressing', 'Ascenseur principal', 'Ascenseur secondaire', 'Palier', 'Couloir'].includes(type)) tempsMinutes = 15;
                else if (['Véranda', 'Escalier principal', 'Escalier secondaire'].includes(type)) tempsMinutes = 25;
                else if (['Garage', 'Parking', 'Terrasse'].includes(type)) tempsMinutes = 30;
                else tempsMinutes = 20;
            }
            if (nbEspaces > 0) hasInputEntered = true;
            minutesPiece = nbEspaces * tempsMinutes;
            m2Piece = nbUnitsForM2 * rInfo.standardM2;
        }
        if (minutesPiece > 0) {
            const baseRoomMinutes = minutesPiece;
            const solVal = document.getElementById(`sol_${roomId}`)?.value || 'non_precise';
            if (solVal === 'moquette') minutesPiece = minutesPiece * 0.85;

            let heavyBonusMins = 0;
            let uncheckedStdCount = 0;
            card.querySelectorAll(`input[id^="p_op_${roomId}_"]`).forEach(cb => {
                const tName = cb.getAttribute('data-task') || '';
                if (HEAVY_OPTIONAL_TASKS[tName]) {
                    if (cb.checked) heavyBonusMins += HEAVY_OPTIONAL_TASKS[tName];
                } else if (!cb.checked) {
                    uncheckedStdCount++;
                }
            });
            if (uncheckedStdCount > 0) {
                minutesPiece = Math.max(baseRoomMinutes * 0.60, minutesPiece - (uncheckedStdCount * 3));
            }
            if (heavyBonusMins > 0) minutesPiece += heavyBonusMins;
        }
        totalM2Bureaux += m2Piece;

        const acc = card.closest('.level-accordion');
        const floorKey = acc ? acc.id : 'floor_default';
        const floorLabel = acc ? acc.getAttribute('data-levelname') : 'Étage';
        if (!activeRoomsByFloor[floorKey]) {
            activeRoomsByFloor[floorKey] = { label: floorLabel, count: 0, rawMinutes: 0 };
        }
        if (hasInputEntered || minutesPiece > 0) {
            activeRoomsByFloor[floorKey].count += 1;
            activeRoomsByFloor[floorKey].rawMinutes += minutesPiece;
        }

        totalMinutesBureauxBrut += minutesPiece;
    });

    const ensemblesEtages = [];
    for (let fKey in activeRoomsByFloor) {
        const fInfo = activeRoomsByFloor[fKey];
        if (fInfo.count >= 2) {
            ensemblesEtages.push(`${fInfo.label} (${fInfo.count} pièces • ${formatMinutesToHours(fInfo.rawMinutes)})`);
        }
    }

    let totalMinutesFacturees = totalMinutesBureauxBrut;
    let min1hApplique = false;
    if (totalMinutesBureauxBrut > 0 && totalMinutesBureauxBrut < 60) {
        totalMinutesFacturees = 60; // Minimum 1h00
        min1hApplique = true;
    }
    subTotals.bureaux += (totalMinutesFacturees / 60) * TAUX_HORAIRE;

    if (hasOspConsommables) {
        let nbEmployes = 1;
        const isEntreprise = document.querySelector('input[name="statut"][value="Entreprise"]')?.checked;
        if (isEntreprise) {
            const inputEmployes = document.getElementById('nbEmployes');
            if (inputEmployes && inputEmployes.value > 0) nbEmployes = parseInt(inputEmployes.value);
        }
        subTotals.bureaux += (nbEmployes * 7.00);
    }

    // Calcul des totaux
    let totalPrestations = Object.values(subTotals).reduce((a, b) => a + b, 0);
    let fraisKm = state.fraisDeplacementBase;
    let discountText = "";

    // Logique Frais de route offerts
    if (fraisKm > 0 && totalPrestations >= SEUIL_FRAIS_ROUTE_OFFERTS) {
        fraisKm = 0;
        discountText += `<div class="price-discount-text" style="color: #e67e22;">🎁 Frais de route offerts (Estimation > 150 €)</div>`;
    }

    total = totalPrestations + fraisKm;
    let originalTotal = total;

    // Logique Remises (VIP, Code Promo)
    let totalDiscountPercent = 0;
    if (state.clientDiscount > 0) totalDiscountPercent += state.clientDiscount;
    if (state.promoDiscountDevis > 0) totalDiscountPercent += state.promoDiscountDevis;

    if (totalDiscountPercent > 0) {
        let discountAmount = originalTotal * totalDiscountPercent;
        total -= discountAmount;
        if (state.clientDiscount > 0) discountText += `<div class="price-discount-text">✓ VIP (-${state.clientDiscount * 100}%)</div>`;
        if (state.promoDiscountDevis > 0) discountText += `<div class="price-discount-text">✓ Code (-${state.promoDiscountDevis * 100}%)</div>`;
    }

    setTotals(originalTotal, total);

    const m2Moquette = parseFloat(document.getElementById('qty_moq')?.value) || 0;
    const m2Chantier = parseFloat(document.getElementById('qty_chantier_m2')?.value) || 0;
    const totalM2Global = totalM2Bureaux + m2Moquette + m2Chantier;

    return {
        total,
        originalTotal,
        discountText,
        totalM2Global,
        bureauxMinutesBrut: totalMinutesBureauxBrut,
        bureauxMinutesFacturees: totalMinutesFacturees,
        min1hApplique,
        ensemblesEtages
    };
}

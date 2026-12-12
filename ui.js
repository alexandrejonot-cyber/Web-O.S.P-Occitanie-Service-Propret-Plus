// ui.js

export function updateTotalPriceDisplay(priceData) {
    const elAmount = document.getElementById('estimatedAmount');
    if (!elAmount) return;

    const totalM2 = Math.round(priceData.totalM2Global || 0);
    const metricsStrip = totalM2 > 0 ? `
    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:6px; font-size:0.78rem; font-weight:700; color:#ffffff;">
        <span style="background:rgba(255,255,255,0.14); padding:4px 9px; border-radius:6px; border:1px solid rgba(255,255,255,0.28);">📐 Surface totale : <strong style="color:var(--vert);">${totalM2} m²</strong></span>
    </div>` : '';

    const mentionForfaitMin = priceData.min1hApplique
        ? `<div style="font-size:0.73rem; color:#d0def0; margin-top:5px; font-weight:600;">ℹ️ Minimum d'intervention : 35,00 € — tarif ajusté au-delà</div>`
        : '';

    let mainPrice = `<div class="price-left-main">`;
    if (priceData.originalTotal > priceData.total) {
        mainPrice += `<span class="price-left-old">${priceData.originalTotal.toFixed(2)} €</span> `;
    }
    mainPrice += `${priceData.total.toFixed(2)} €*</div>`;
    
    let mentionMinimum = (priceData.total > 0 && priceData.total < 35.00) ? 
        `<div class="price-min-alert" style="margin-top:8px;">💡 Astuce : Un minimum de facturation de 35,00 € s'applique. Ajoutez d'autres prestations.</div>` : "";

    if (priceData.originalTotal === 0) {
        elAmount.innerHTML = `<div class="price-left-main">0.00 €*</div>`;
    } else {
        elAmount.innerHTML = mainPrice + metricsStrip + mentionForfaitMin + (priceData.discountText || '') + mentionMinimum;
    }
}

export function displayDistanceMessage(type, message) {
    const msgBox = document.getElementById('distanceResultMsg');
    if (!msgBox) return;
    
    msgBox.className = `distance-result-msg ${type}`; 
    msgBox.innerHTML = message;
    msgBox.style.display = 'block';
}

export function toggleModal(modalId, forceState) {
    const modal = document.getElementById(modalId);
    if(modal) modal.style.display = forceState ? 'flex' : 'none';
}


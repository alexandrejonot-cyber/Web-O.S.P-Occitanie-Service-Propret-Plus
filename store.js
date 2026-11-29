// store.js

const state = {
    langKey: document.documentElement.lang ? document.documentElement.lang.toLowerCase() : 'fr',
    activeServices: [],
    planData: {},
    clientDiscount: 0,
    activeClientCode: "",
    promoDiscountDevis: 0,
    activePromoCodeDevis: "",
    fraisDeplacementBase: 0,
    fraisDeplacementKilometrique: 0,
    evtPendantData: { totalCost: 0, totalHours: 0, dayHours: 0, nightHours: 0, dayCost: 0, nightCost: 0 },
    holidayPromoActive: false,
    originalTotalValue: 0,
    currentTotalValue: 0
};

export const getState = () => state;
export const getLang = () => state.langKey;

export const setFraisDeplacement = (base, km) => {
    state.fraisDeplacementBase = base;
    state.fraisDeplacementKilometrique = km;
};

export const setDiscounts = (clientRemise, clientCode, promoRemise, promoCode) => {
    state.clientDiscount = clientRemise;
    state.activeClientCode = clientCode;
    state.promoDiscountDevis = promoRemise;
    state.activePromoCodeDevis = promoCode;
};

export const setTotals = (original, current) => {
    state.originalTotalValue = original;
    state.currentTotalValue = current;
};

export const addActiveService = (serviceId) => {
    if (!state.activeServices.includes(serviceId)) {
        state.activeServices.push(serviceId);
    }
};

export const removeActiveService = (serviceId) => {
    state.activeServices = state.activeServices.filter(id => id !== serviceId);
};

export const setHolidayPromo = (isActive) => {
    state.holidayPromoActive = isActive;
};
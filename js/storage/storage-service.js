// @ts-check

import util from "/js/util.js";

const storageService = {
    /**
     * @param {string} key 
     * @param {any} fallback 
     * @returns {any}
     */
    get(key, fallback = null) {
        const storedValue = localStorage.getItem(key);

        if (storedValue === null) {
            return fallback;
        }

        try {
            return JSON.parse(storedValue);
        } catch (error) {
            console.error(`Não foi possível ler os dados da chave "${key}".`, error);
            return fallback;
        }
    },

    /**
     * @param {string} key 
     * @param {any} value 
     */
    set(key, value) {
        localStorage.setItem(key, JSON.stringify(util.convertDatesToISO(value)));
    },

    /**
     * @param {string} key 
     */
    remove(key) {
        localStorage.removeItem(key);
    }
};

export default storageService;

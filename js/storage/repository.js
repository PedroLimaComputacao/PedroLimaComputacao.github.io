// @ts-check

import storageService from "./storage-service.js";
/**@import {Brand, UUID} from "js/util.js" */

/**
 * @template {{id: Brand<UUID, T>}} T
 * @typedef {T & {createdAt: string|Date, updatedAt: string|Date}} Dated
 */

/**
 * Base class for repositories that persist records through `storageService`.
 * @template {{id: Brand<UUID, T>}} T
 * @abstract
 */
class Repository {
    /**
     * @param {string} storageKey Key used to identify this repository's stored data.
     * @param {T[]} [initialData=[]] Records to store when no data exists yet.
     */
    constructor(storageKey, initialData = []) {

        if (new.target === Repository) {
            throw new TypeError("Repository é uma classe abstrata e não pode ser instanciada diretamente.");
        }

        this.storageKey = "justaparte:" + storageKey;
        this.initialData = initialData;
    }

    /**
       * @returns {((a: T, b: T) => number) | undefined}
       */
    get defaultSorting() {
        return undefined;
    }

    /**
     * Returns all records, initializing storage with `initialData` if needed.
     * @returns {T[]}
     */
    listar() {
        const data = storageService.get(this.storageKey, null);

        if (data !== null) {
            if (this.defaultSorting)
                data.sort(this.defaultSorting);
            return data;
        }

        if (this.defaultSorting)
            this.initialData.sort(this.defaultSorting);

        storageService.set(this.storageKey, this.initialData);
        return storageService.get(this.storageKey, []);
    }

    /**
     * Finds a record by its ID.
     * @param {string|Brand<UUID,T>} id Record ID.
     * @returns {T|null} The matching record, or `null` if it does not exist.
     */
    buscarPorId(id) {
        return this.listar().find((item) => item.id === id) || null;
    }

    /**
     * Resolves IDs to records, preserving the input order. Missing IDs map to `null`.
     * @param {string[]} ids Record IDs to resolve.
     * @returns {(T|null)[]}
     */
    mapearPorIds(ids) {
        const items = this.listar();
        const mappedItems = ids.map((id) => items.find((item) => item.id === id) || null);
        return mappedItems;
    }

    /**
     * Creates and persists a record with a generated ID and timestamps.
     * @param {Omit<T, "id">} data Record fields to store.
     * @returns {Dated<T>}
     */
    criar(data) {
        return this.criarVarios([data])[0];
    }

    /**
     * Creates and persists several records with a generated IDs and timestamps at once.
     * @param {Omit<T, "id">[]} array 
     */
    criarVarios(array) {
        const items = this.listar();
        const now = new Date().toISOString();

        const createdItems = array.map(data => {
            const item = /** @type {Dated<T>} */ ({
                ...data,
                id: crypto.randomUUID(),
                createdAt: now,
                updatedAt: now
            });

            items.push(item);
            storageService.set(this.storageKey, items);
            return item;
        });

        return createdItems;
    }

    /**
     * Updates and persists a record.
     * @param {string} id ID of the record to update.
     * @param {Partial<T>} data Fields to apply to the record.
     * @returns {T|null} The updated record, or `null` if it does not exist.
     */
    atualizar(id, data) {
        const items = this.listar();
        const itemIndex = items.findIndex((item) => item.id === id);

        if (itemIndex === -1) {
            return null;
        }

        const updatedItem = {
            ...items[itemIndex],
            ...data,
            id,
            updatedAt: new Date().toISOString()
        };

        items[itemIndex] = updatedItem;
        storageService.set(this.storageKey, items);
        return updatedItem;
    }

    /**
     * Deletes a record by ID.
     * @param {string} id ID of the record to delete.
     * @returns {boolean} Whether a record was deleted.
     */
    excluir(id) {
        const items = this.listar();
        const remainingItems = items.filter((item) => item.id !== id);

        if (remainingItems.length === items.length) {
            return false;
        }

        storageService.set(this.storageKey, remainingItems);
        return true;
    }
}

export default Repository;

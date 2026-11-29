// @ts-check

import GruposRepository from "./entities/grupos-repository.js";
import Repository from "./repository.js";

/**
 * @import {Brand, UUID} from "/js/util.js"
 * @import {Grupo} from "/js/storage/entities/grupos-repository.js"
 */

/**
 * Repository for data scoped to a group.
 * @template {{id: Brand<UUID, T>}} T
 * @extends {Repository<T>}
 * @abstract
 */
export default class GroupedRepository extends Repository {
    /**
     * Creates a repository whose storage key is scoped to the given group.
     * Initial data is applied only to `grupo-1`.
     * @param {Brand<UUID, Grupo>} groupId - The identifier of the group.
     * @param {string} storageKey - The base storage key.
     * @param {T[]} [initialData=[]] - Initial repository data.
     */
    constructor(groupId, storageKey, initialData = []) {

        if (new.target === GroupedRepository) {
            throw new TypeError("GroupedRepository é uma classe abstrata e não pode ser instanciada diretamente.");
        }

        const grupo1 = /**@type {Brand<UUID, Grupo>} */ ('grupo-1');
        super(`${storageKey}:${groupId}`, groupId === grupo1 ? initialData : []);

        this.groupRepository = new GruposRepository();
    }
}
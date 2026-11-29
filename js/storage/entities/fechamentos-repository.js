// @ts-check

/**
 * @import {Brand, DateString, UUID} from "/js/util.js" 
 * @import {Grupo} from "/js/storage/entities/grupos-repository.js"
*/

import GroupedRepository from "/js/storage/grouped-repository.js";

/**
 * @typedef {Object} Fechamento
 * @property {Brand<UUID, Fechamento>} id
 * @property {DateString} data
 */

/**@type {Fechamento[]} */
const initialCloses = [];

/**@extends {GroupedRepository<Fechamento>} */
export default class FechamentoRepository extends GroupedRepository {
    /**
     * @param {Brand<UUID, Grupo>} groupId 
     */
    constructor(groupId) {
        super(groupId, "fechamentos", initialCloses);
    }
}
// @ts-check

import Repository from "../repository.js";
/**
 * @import {Usuario}  from "./usuarios-repository.js"
 * @import {Brand, UUID} from "/js/util.js" 
 */

/**
 * @typedef Grupo
 * @property {Brand<UUID, Grupo>} id
 * @property {string} nome
 * @property {Brand<UUID, Usuario>} admin
 */

const initialGroups = /**@type {Grupo[]} */([
    {
        id: /**@type {Brand<UUID, Grupo>} */ ("grupo-1"),
        nome: "Casa Compartilhada",
        admin: /**@type {Brand<UUID, Usuario>} */ ("usuario-pedro"),
    },
]);

/**@extends {Repository<Grupo>} */
export default class GruposRepository extends Repository {
    constructor() {
        super("grupos", initialGroups);
    }
}

// @ts-check

/**
 * @import {Participante} from "/js/storage/entities/participantes-repository.js"
 */


/**
 * @typedef {`${string}-${string}`} InitialID - Temporário. Apenas para inicialização de repositórios
 * @typedef {`${string}-${string}-${string}-${string}-${string}`|InitialID} UUID
 */
/**
 * A string in the format "YYYY-MM-DD" representing a date
 * @typedef {Brand<`${number}-${number}-${number}`, Date>} DateString
 */
/**
 * @template K
 * @template { Object } T
 * @typedef { K & { __brand: T } } Brand
 */

const util = Object.freeze({
    /**
     * Transforma um valor numérico em uma string no formato R$ #,##
     * @param {number} valor - Valor a ser exibido.
     * @param {boolean} [comPrefixo = true] - Se deve ou não incluir o prefixo "R$".
     */
    emReais(valor, comPrefixo = true) {
        if (comPrefixo)
            return Number(valor)
                .toLocaleString(
                    undefined,
                    {
                        style: "currency",
                        currency: "BRL"
                    }
                );

        else
            return Number(valor)
                .toLocaleString(
                    undefined,
                    {
                        maximumFractionDigits: 2,
                        minimumFractionDigits: 2
                    }
                );
    },

    /**
     * @param {DateString} date
     */
    formatDate(date) {
        return date.split("-").reverse().join("/");
    },

    getDateString() {
        return /**@type {DateString} */ (new Intl.DateTimeFormat('en-CA', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format());
    },

    /**
     * Remove valores `null` e `undefined` de um array, preservando outros valores falsy (como `0`, `false` e `""`).
     *
     * @template T
     * @param {readonly T[]} array
     * @returns {NonNullable<T>[]}
     */
    compact(array) {
        return array.filter((item) => item != null);
    },

    /**
     * @template T
     * @param {T} value
     * @returns {NonNullable<T>}
     */
    assertNonNull(value) {
        if (value == null) throw new Error("Valor nulo inesperado");
        return value;
    },

    /**
     * Remove os espaços em branco das extremidades de cada linha do texto.
     * @param {string} text
     * @returns {string}
     */
    trimLines(text) {
        text = text + "";

        return text
            .split(/\r?\n/)
            .map(line => line.trim())
            .join('\n');
    },

    /**
     * Realiza uma varredura profunda (deep scan) em um objeto ou array,
     * convertendo recursivamente todas as instâncias de Date para strings no formato ISO 8601.
     *
     * @param {any} obj - O objeto, array ou valor primitivo a ser processado.
     * @returns {any} Um novo objeto com as datas convertidas para ISO string.
     */
    convertDatesToISO(obj) {
        if (obj === null || typeof obj !== 'object') {
            return obj;
        }
        if (obj instanceof Date) {
            return obj.toISOString();
        }
        if (Array.isArray(obj)) {
            return obj.map(item => this.convertDatesToISO(item));
        }
        const result = /**@type {any} */ ({});
        for (const key of Object.keys(obj)) {
            result[key] = this.convertDatesToISO(obj[key]);
        }

        return result;
    },

    /**
     * Calcula a lista mínima de transferências para quitar os saldos de um grupo.
     *
     * @param {Array<[Brand<UUID, Participante>, number|{saldo:number}]>} saldos Lista de tuplas [pessoaId, valor].
     *  - valor > 0: pessoa recebeu mais do que pagou (precisa pagar / devedor).
     *  - valor < 0: pessoa pagou mais do que recebeu (precisa receber / credor).
     *  - valor === 0: pessoa já está quitada.
     * @returns {Array<{pagador: Brand<UUID, Participante>, recebedor: Brand<UUID, Participante>, valor: number}>}
     */
    calcularTransferenciasMinimas(saldos) {
        /**
         *
         * @param {typeof saldos[number][1]} valor
         */
        function getValor(valor) {
            if (typeof valor === "number") return valor;
            else if (typeof valor === "object" && "saldo" in valor) return valor.saldo;
            else throw new Error(`Unexpected valur for "valor": ${valor} (${typeof valor})`);
        }

        // 1. Assert inicial: verifica se o somatório dos valores é zero
        // Usamos Math.round para evitar falsos negativos por ponto flutuante (ex: 1e-15)
        const somaTotalCentavos = saldos.reduce(
            (acc, [, valor]) => acc + Math.round(getValor(valor) * 100),
            0
        );

        console.assert(
            somaTotalCentavos === 0,
            `Erro: O somatório dos saldos deve ser zero, mas resultou em ${somaTotalCentavos / 100}`
        );

        if (somaTotalCentavos !== 0) {
            throw new Error(
                `O somatório dos valores deve ser zero. Diferença encontrada: R$ ${(somaTotalCentavos / 100).toFixed(2)}`
            );
        }

        // 2. Separa devedores (valor > 0) e credores (valor < 0) convertendo para centavos
        const devedores = []; // Precisam pagar
        const credores = []; // Precisam receber

        for (const [pessoaId, valor] of saldos) {
            const centavos = Math.round(getValor(valor) * 100);

            if (centavos > 0) {
                devedores.push({ id: pessoaId, valor: centavos });
            } else if (centavos < 0) {
                // Armazenamos o valor absoluto para facilitar a comparação
                credores.push({ id: pessoaId, valor: Math.abs(centavos) });
            }
            // Se centavos === 0, a pessoa já está quitada e é ignorada
        }

        const transferencias = [];

        // 3. Abordagem Gulosa (Greedy): pareia o maior devedor com o maior credor
        while (devedores.length > 0 && credores.length > 0) {
            // Ordena do maior para o menor saldo
            devedores.sort((a, b) => b.valor - a.valor);
            credores.sort((a, b) => b.valor - a.valor);

            const maiorDevedor = devedores[0];
            const maiorCredor = credores[0];

            // O valor da transferência é o menor entre o que o devedor deve e o que o credor tem a receber
            const valorTransferido = Math.min(maiorDevedor.valor, maiorCredor.valor);

            transferencias.push({
                pagador: maiorDevedor.id,
                recebedor: maiorCredor.id,
                valor: valorTransferido / 100 // Converte de volta para reais/unidades decimais
            });

            // Atualiza os saldos restantes
            maiorDevedor.valor -= valorTransferido;
            maiorCredor.valor -= valorTransferido;

            // Remove quem já zerou o saldo
            if (maiorDevedor.valor === 0) devedores.shift();
            if (maiorCredor.valor === 0) credores.shift();
        }

        return transferencias;
    },

    /**
     * @param {string} email
     * @returns {boolean}
     */
    isValidEmail(email) {
        if (typeof email !== "string") return false;

        const trimmed = email.trim();
        // Checks: non-empty local part, single '@', domain with at least one dot,
        // and a top-level domain of at least 2 characters, with no whitespace.
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

        return emailRegex.test(trimmed);
    },

    /**
     * @param {InputEvent} e
     */
    reaisInput(e) {
        const target = e.target;
        if (!(target instanceof HTMLInputElement)) return;

        const numericValue = util.reaisToNumber(target.value);
        if (numericValue === null) {
            target.value = '';
            return;
        }


        target.value = util.emReais(numericValue);
    },

    /**
     * @param {string} str 
     */
    reaisToNumber(str) {
        let digits = str.replace(/\D/g, '');

        if (!digits) {
            return null;
        }

        return parseInt(digits, 10) / 100;
    },

    /**
     * @param {number} v
     */
    normalizar2decimais(v) { return Math.round(v * 100) / 100 },

    /**
     * @param {File} file
     * @returns {Promise<string>}
     */
    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(/**@type {string} */(reader.result)); // full data URL: "data:image/png;base64,..."
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(file);
        });
    },

    /**
     * @param {any} n
     * @param {number} [fallback=0]
     * @returns {number}
     */
    ifNaN(n, fallback = 0) {
        const num = Number(n);
        return Number.isNaN(num) ? fallback : num;
    },

    /**
     * Valida uma senha com regra mínima equilibrada.
     * @param {string} password
     * @returns {{ valid: boolean, reason?: string }}
     */
    validatePassword(password) {
        if (typeof password !== "string") {
            return { valid: false, reason: "Senha inválida." };
        }

        if (password.length < 8) {
            return { valid: false, reason: "Use pelo menos 8 caracteres." };
        }

        if (password.length > 128) {
            return { valid: false, reason: "A senha deve ter no máximo 128 caracteres." };
        }

        const normalized = password.trim().toLowerCase();
        const blocklist = new Set([
            "12345678",
            "123456789",
            "1234567890",
            "password",
            "password123",
            "qwerty123",
            "admin123",
            "abc12345",
        ]);

        if (blocklist.has(normalized)) {
            return { valid: false, reason: "Escolha uma senha menos óbvia." };
        }

        return { valid: true };
    },
});

export default util;

/**
 * Asserts that a condition is truthy, throwing an error if it is falsy.
 * Narrows boolean expressions or guard conditions in the invoking scope.
 *
 * @param {unknown} condition - The condition to evaluate.
 * @param {string} [message="Assertion failed"] - Error message if assertion fails.
 * @returns {asserts condition}
 */
export function assert(condition, message = "Assertion failed") {
    if (!condition) {
        throw new Error(message);
    }
}

/**
 * @typedef {{
 *   string: string;
 *   number: number;
 *   boolean: boolean;
 *   bigint: bigint;
 *   symbol: symbol;
 *   undefined: undefined;
 *   null: null;
 *   function: (...args: any[]) => any;
 *   object: object;
 *   array: readonly unknown[];
 * }} TypeMap
 */

/**
 * Asserts that a value matches the expected runtime type and returns it narrowed.
 *
 * @template T
 * @template {keyof TypeMap} K
 * @param {T} value
 * @param {K} expectedType
 * @returns {0 extends (1 & T)
 *   ? TypeMap[K]
 *   : unknown extends T
 *     ? TypeMap[K]
 *     : Extract<T, TypeMap[K]>}
 */
export function assertType(value, expectedType) {
    const isValid =
        expectedType === 'null'
            ? value === null
            : expectedType === 'array'
                ? Array.isArray(value)
                : expectedType === 'object'
                    ? typeof value === 'object' && value !== null && !Array.isArray(value)
                    : typeof value === expectedType;

    if (!isValid) {
        const actualType =
            value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
        throw new TypeError(`Expected type "${expectedType}", but received "${actualType}".`);
    }

    return /** @type {any} */ (value);
}
import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}


export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CAONCW2MYU5JAL36KSCXKP2I74Q6I3VAKZHNQIS4PV4TUB2E3WAHTR6G",
  }
} as const


/**
 * Expedición en curso de un jugador.
 */
export interface Run {
  climbs: u32;
  /**
 * Ledger aproximado en que vence si no vuelves a subir.
 */
expires_ledger: u32;
  points: u32;
  started_ledger: u32;
}


/**
 * Resultado de una subida.
 */
export interface Climb {
  chance: u32;
  climbs: u32;
  gained: u32;
  /**
 * Tirada del contrato (0-99). Éxito si roll < chance.
 */
roll: u32;
  /**
 * Puntos de la expedición después de la subida (0 si hubo erupción).
 */
run_points: u32;
  success: boolean;
  volcano: u32;
}

export const Errors = {
  1: {message:"InvalidVolcano"},
  2: {message:"NoActiveRun"}
}


/**
 * Historial del jugador.
 */
export interface Stats {
  /**
 * Mejor expedición cobrada.
 */
best_run: u32;
  cash_outs: u32;
  climbs: u32;
  eruptions: u32;
  /**
 * Puntos guardados en total (solo los de expediciones cobradas).
 */
total: u32;
}


export interface Record {
  ledger: u32;
  player: string;
  points: u32;
}


export interface Volcano {
  /**
 * Probabilidad base de llegar a la cima (0-100).
 */
chance: u32;
  id: u32;
  name: string;
  /**
 * Puntos que suma llegar a la cima.
 */
points: u32;
}




export interface Client {
  /**
   * Construct and simulate a climb transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Sube un volcán. Si no hay expedición, empieza una nueva.
   */
  climb: ({player, volcano_id}: {player: string, volcano_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Climb>>

  /**
   * Construct and simulate a games transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Total de subidas jugadas en el contrato.
   */
  games: (options?: MethodOptions) => Promise<AssembledTransaction<u32>>

  /**
   * Construct and simulate a get_run transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Expedición en curso (None si no hay o si ya expiró).
   */
  get_run: ({player}: {player: string}, options?: MethodOptions) => Promise<AssembledTransaction<Option<Run>>>

  /**
   * Construct and simulate a cash_out transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Baja del volcán y guarda los puntos de la expedición.
   */
  cash_out: ({player}: {player: string}, options?: MethodOptions) => Promise<AssembledTransaction<Stats>>

  /**
   * Construct and simulate a get_stats transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_stats: ({player}: {player: string}, options?: MethodOptions) => Promise<AssembledTransaction<Stats>>

  /**
   * Construct and simulate a volcanoes transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Lista de volcanes con su probabilidad base y premio.
   */
  volcanoes: (options?: MethodOptions) => Promise<AssembledTransaction<Array<Volcano>>>

  /**
   * Construct and simulate a get_record transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_record: (options?: MethodOptions) => Promise<AssembledTransaction<Option<Record>>>

  /**
   * Construct and simulate a keep_alive transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Cualquiera puede pagar para extender el TTL de sus estadísticas
   * sin jugar (por ejemplo antes de irse de vacaciones).
   */
  keep_alive: ({player}: {player: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a next_chance transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Probabilidad real de la próxima subida a un volcán para este jugador.
   */
  next_chance: ({player, volcano_id}: {player: string, volcano_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<u32>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAAAQAAACNFeHBlZGljacOzbiBlbiBjdXJzbyBkZSB1biBqdWdhZG9yLgAAAAAAAAAAA1J1bgAAAAAEAAAAAAAAAAZjbGltYnMAAAAAAAQAAAA1TGVkZ2VyIGFwcm94aW1hZG8gZW4gcXVlIHZlbmNlIHNpIG5vIHZ1ZWx2ZXMgYSBzdWJpci4AAAAAAAAOZXhwaXJlc19sZWRnZXIAAAAAAAQAAAAAAAAABnBvaW50cwAAAAAABAAAAAAAAAAOc3RhcnRlZF9sZWRnZXIAAAAAAAQ=",
        "AAAAAQAAABhSZXN1bHRhZG8gZGUgdW5hIHN1YmlkYS4AAAAAAAAABUNsaW1iAAAAAAAABwAAAAAAAAAGY2hhbmNlAAAAAAAEAAAAAAAAAAZjbGltYnMAAAAAAAQAAAAAAAAABmdhaW5lZAAAAAAABAAAADRUaXJhZGEgZGVsIGNvbnRyYXRvICgwLTk5KS4gw4l4aXRvIHNpIHJvbGwgPCBjaGFuY2UuAAAABHJvbGwAAAAEAAAARVB1bnRvcyBkZSBsYSBleHBlZGljacOzbiBkZXNwdcOpcyBkZSBsYSBzdWJpZGEgKDAgc2kgaHVibyBlcnVwY2nDs24pLgAAAAAAAApydW5fcG9pbnRzAAAAAAAEAAAAAAAAAAdzdWNjZXNzAAAAAAEAAAAAAAAAB3ZvbGNhbm8AAAAABA==",
        "AAAABAAAAAAAAAAAAAAABUVycm9yAAAAAAAAAgAAAAAAAAAOSW52YWxpZFZvbGNhbm8AAAAAAAEAAAAAAAAAC05vQWN0aXZlUnVuAAAAAAI=",
        "AAAAAQAAABZIaXN0b3JpYWwgZGVsIGp1Z2Fkb3IuAAAAAAAAAAAABVN0YXRzAAAAAAAABQAAABpNZWpvciBleHBlZGljacOzbiBjb2JyYWRhLgAAAAAACGJlc3RfcnVuAAAABAAAAAAAAAAJY2FzaF9vdXRzAAAAAAAABAAAAAAAAAAGY2xpbWJzAAAAAAAEAAAAAAAAAAllcnVwdGlvbnMAAAAAAAAEAAAAPlB1bnRvcyBndWFyZGFkb3MgZW4gdG90YWwgKHNvbG8gbG9zIGRlIGV4cGVkaWNpb25lcyBjb2JyYWRhcykuAAAAAAAFdG90YWwAAAAAAAAE",
        "AAAAAQAAAAAAAAAAAAAABlJlY29yZAAAAAAAAwAAAAAAAAAGbGVkZ2VyAAAAAAAEAAAAAAAAAAZwbGF5ZXIAAAAAABMAAAAAAAAABnBvaW50cwAAAAAABA==",
        "AAAAAQAAAAAAAAAAAAAAB1ZvbGNhbm8AAAAABAAAAC5Qcm9iYWJpbGlkYWQgYmFzZSBkZSBsbGVnYXIgYSBsYSBjaW1hICgwLTEwMCkuAAAAAAAGY2hhbmNlAAAAAAAEAAAAAAAAAAJpZAAAAAAABAAAAAAAAAAEbmFtZQAAABAAAAAhUHVudG9zIHF1ZSBzdW1hIGxsZWdhciBhIGxhIGNpbWEuAAAAAAAABnBvaW50cwAAAAAABA==",
        "AAAABQAAAAAAAAAAAAAACkNsaW1iRXZlbnQAAAAAAAEAAAAFY2xpbWIAAAAAAAACAAAAAAAAAAZwbGF5ZXIAAAAAABMAAAABAAAAAAAAAAZyZXN1bHQAAAAAB9AAAAAFQ2xpbWIAAAAAAAAAAAAAAA==",
        "AAAABQAAAAAAAAAAAAAAC1JlY29yZEV2ZW50AAAAAAEAAAAGcmVjb3JkAAAAAAACAAAAAAAAAAZwbGF5ZXIAAAAAABMAAAABAAAAAAAAAAZwb2ludHMAAAAAAAQAAAAAAAAAAA==",
        "AAAABQAAAAAAAAAAAAAADENhc2hPdXRFdmVudAAAAAEAAAAHY2FzaG91dAAAAAACAAAAAAAAAAZwbGF5ZXIAAAAAABMAAAABAAAAAAAAAAZwb2ludHMAAAAAAAQAAAAAAAAAAA==",
        "AAAAAAAAADpTdWJlIHVuIHZvbGPDoW4uIFNpIG5vIGhheSBleHBlZGljacOzbiwgZW1waWV6YSB1bmEgbnVldmEuAAAAAAAFY2xpbWIAAAAAAAACAAAAAAAAAAZwbGF5ZXIAAAAAABMAAAAAAAAACnZvbGNhbm9faWQAAAAAAAQAAAABAAAH0AAAAAVDbGltYgAAAA==",
        "AAAAAAAAAChUb3RhbCBkZSBzdWJpZGFzIGp1Z2FkYXMgZW4gZWwgY29udHJhdG8uAAAABWdhbWVzAAAAAAAAAAAAAAEAAAAE",
        "AAAAAAAAADZFeHBlZGljacOzbiBlbiBjdXJzbyAoTm9uZSBzaSBubyBoYXkgbyBzaSB5YSBleHBpcsOzKS4AAAAAAAdnZXRfcnVuAAAAAAEAAAAAAAAABnBsYXllcgAAAAAAEwAAAAEAAAPoAAAH0AAAAANSdW4A",
        "AAAAAAAAADdCYWphIGRlbCB2b2xjw6FuIHkgZ3VhcmRhIGxvcyBwdW50b3MgZGUgbGEgZXhwZWRpY2nDs24uAAAAAAhjYXNoX291dAAAAAEAAAAAAAAABnBsYXllcgAAAAAAEwAAAAEAAAfQAAAABVN0YXRzAAAA",
        "AAAAAAAAAAAAAAAJZ2V0X3N0YXRzAAAAAAAAAQAAAAAAAAAGcGxheWVyAAAAAAATAAAAAQAAB9AAAAAFU3RhdHMAAAA=",
        "AAAAAAAAADRMaXN0YSBkZSB2b2xjYW5lcyBjb24gc3UgcHJvYmFiaWxpZGFkIGJhc2UgeSBwcmVtaW8uAAAACXZvbGNhbm9lcwAAAAAAAAAAAAABAAAD6gAAB9AAAAAHVm9sY2FubwA=",
        "AAAAAAAAAAAAAAAKZ2V0X3JlY29yZAAAAAAAAAAAAAEAAAPoAAAH0AAAAAZSZWNvcmQAAA==",
        "AAAAAAAAAHVDdWFscXVpZXJhIHB1ZWRlIHBhZ2FyIHBhcmEgZXh0ZW5kZXIgZWwgVFRMIGRlIHN1cyBlc3RhZMOtc3RpY2FzCnNpbiBqdWdhciAocG9yIGVqZW1wbG8gYW50ZXMgZGUgaXJzZSBkZSB2YWNhY2lvbmVzKS4AAAAAAAAKa2VlcF9hbGl2ZQAAAAAAAQAAAAAAAAAGcGxheWVyAAAAAAATAAAAAA==",
        "AAAAAAAAAEdQcm9iYWJpbGlkYWQgcmVhbCBkZSBsYSBwcsOzeGltYSBzdWJpZGEgYSB1biB2b2xjw6FuIHBhcmEgZXN0ZSBqdWdhZG9yLgAAAAALbmV4dF9jaGFuY2UAAAAAAgAAAAAAAAAGcGxheWVyAAAAAAATAAAAAAAAAAp2b2xjYW5vX2lkAAAAAAAEAAAAAQAAAAQ=" ]),
      options
    )
  }
  public readonly fromJSON = {
    climb: this.txFromJSON<Climb>,
        games: this.txFromJSON<u32>,
        get_run: this.txFromJSON<Option<Run>>,
        cash_out: this.txFromJSON<Stats>,
        get_stats: this.txFromJSON<Stats>,
        volcanoes: this.txFromJSON<Array<Volcano>>,
        get_record: this.txFromJSON<Option<Record>>,
        keep_alive: this.txFromJSON<null>,
        next_chance: this.txFromJSON<u32>
  }
}
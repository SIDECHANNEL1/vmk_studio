/* @ts-self-types="./rynk_wasm.d.ts" */

/**
 * Live Rynk client handle exposed to JavaScript.
 *
 * Wraps the session's `Client` + `Driver`. All methods are `&self`: a parked
 * `next_topic()` pull and up to four requests run concurrently (full-duplex),
 * with replies matched back by SEQ. Overlapping a `read_all_*` pager with a
 * bulk write is correct, just slower.
 * Dropping the handle, or closing the JS link, ends the session; the link
 * itself stays open until the page closes it.
 */
export class RynkClient {
    static __wrap(ptr) {
        const obj = Object.create(RynkClient.prototype);
        obj.__wbg_ptr = ptr;
        RynkClientFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        RynkClientFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_rynkclient_free(ptr, 0);
    }
    /**
     * @returns {Promise<void>}
     */
    bootloader_jump() {
        const ret = wasm.rynkclient_bootloader_jump(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} slot
     * @returns {Promise<void>}
     */
    clear_ble_profile(slot) {
        const ret = wasm.rynkclient_clear_ble_profile(this.__wbg_ptr, slot);
        return ret;
    }
    /**
     * @param {number} slot
     * @returns {Promise<void>}
     */
    disconnect_ble_profile(slot) {
        const ret = wasm.rynkclient_disconnect_ble_profile(this.__wbg_ptr, slot);
        return ret;
    }
    /**
     * @returns {Promise<BatteryStatus>}
     */
    get_battery_status() {
        const ret = wasm.rynkclient_get_battery_status(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<BehaviorConfig>}
     */
    get_behavior() {
        const ret = wasm.rynkclient_get_behavior(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<DeviceCapabilities>}
     */
    get_capabilities() {
        const ret = wasm.rynkclient_get_capabilities(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} index
     * @returns {Promise<Combo>}
     */
    get_combo(index) {
        const ret = wasm.rynkclient_get_combo(this.__wbg_ptr, index);
        return ret;
    }
    /**
     * @param {number} start_index
     * @returns {Promise<GetComboBulkResponse>}
     */
    get_combo_bulk(start_index) {
        const ret = wasm.rynkclient_get_combo_bulk(this.__wbg_ptr, start_index);
        return ret;
    }
    /**
     * @returns {Promise<ConnectionStatus>}
     */
    get_connection_status() {
        const ret = wasm.rynkclient_get_connection_status(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<ConnectionType>}
     */
    get_connection_type() {
        const ret = wasm.rynkclient_get_connection_type(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<number>}
     */
    get_current_layer() {
        const ret = wasm.rynkclient_get_current_layer(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<number>}
     */
    get_default_layer() {
        const ret = wasm.rynkclient_get_default_layer(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<DeviceInfo>}
     */
    get_device_info() {
        const ret = wasm.rynkclient_get_device_info(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} encoder_id
     * @param {number} layer
     * @returns {Promise<EncoderAction>}
     */
    get_encoder(encoder_id, layer) {
        const ret = wasm.rynkclient_get_encoder(this.__wbg_ptr, encoder_id, layer);
        return ret;
    }
    /**
     * @param {number} index
     * @returns {Promise<Fork>}
     */
    get_fork(index) {
        const ret = wasm.rynkclient_get_fork(this.__wbg_ptr, index);
        return ret;
    }
    /**
     * @param {number} layer
     * @param {number} row
     * @param {number} col
     * @returns {Promise<KeyAction>}
     */
    get_key(layer, row, col) {
        const ret = wasm.rynkclient_get_key(this.__wbg_ptr, layer, row, col);
        return ret;
    }
    /**
     * @param {number} layer
     * @param {number} start_row
     * @param {number} start_col
     * @returns {Promise<GetKeymapBulkResponse>}
     */
    get_keymap_bulk(layer, start_row, start_col) {
        const ret = wasm.rynkclient_get_keymap_bulk(this.__wbg_ptr, layer, start_row, start_col);
        return ret;
    }
    /**
     * @returns {Promise<LayoutInfo>}
     */
    get_layout() {
        const ret = wasm.rynkclient_get_layout(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<LedIndicator>}
     */
    get_led_indicator() {
        const ret = wasm.rynkclient_get_led_indicator(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<LockStatus>}
     */
    get_lock_status() {
        const ret = wasm.rynkclient_get_lock_status(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<MatrixState>}
     */
    get_matrix_state() {
        const ret = wasm.rynkclient_get_matrix_state(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} index
     * @returns {Promise<Morse>}
     */
    get_morse(index) {
        const ret = wasm.rynkclient_get_morse(this.__wbg_ptr, index);
        return ret;
    }
    /**
     * @param {number} start_index
     * @returns {Promise<GetMorseBulkResponse>}
     */
    get_morse_bulk(start_index) {
        const ret = wasm.rynkclient_get_morse_bulk(this.__wbg_ptr, start_index);
        return ret;
    }
    /**
     * @param {number} slot
     * @returns {Promise<PeripheralStatus>}
     */
    get_peripheral_status(slot) {
        const ret = wasm.rynkclient_get_peripheral_status(this.__wbg_ptr, slot);
        return ret;
    }
    /**
     * @returns {Promise<boolean>}
     */
    get_sleep_state() {
        const ret = wasm.rynkclient_get_sleep_state(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<ProtocolVersion>}
     */
    get_version() {
        const ret = wasm.rynkclient_get_version(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<number>}
     */
    get_wpm() {
        const ret = wasm.rynkclient_get_wpm(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<void>}
     */
    lock() {
        const ret = wasm.rynkclient_lock(this.__wbg_ptr);
        return ret;
    }
    /**
     * Bytes `ops` take of the keyboard's macro memory, `macro_space_size`: their
     * encoding behind its length, a postcard varint the way the firmware keeps a
     * slot. More than any keyboard holds when they overflow a `Macro`.
     * @param {MacroOp[]} ops
     * @returns {number}
     */
    macro_size(ops) {
        const ptr0 = passArrayJsValueToWasm0(ops, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.rynkclient_macro_size(this.__wbg_ptr, ptr0, len0);
        return ret >>> 0;
    }
    /**
     * Pull the next recognized topic push (server→host). Parks until one
     * arrives; rejects when the link dies. Unrecognized topics are skipped.
     * JS drives this in a loop, like the native `next_topic()` pull, and it
     * runs concurrently with the request methods.
     * @returns {Promise<TopicEvent>}
     */
    next_topic() {
        const ret = wasm.rynkclient_next_topic(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<Combo[]>}
     */
    read_all_combos() {
        const ret = wasm.rynkclient_read_all_combos(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<KeyAction[]>}
     */
    read_all_keymap() {
        const ret = wasm.rynkclient_read_all_keymap(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Promise<Morse[]>}
     */
    read_all_morses() {
        const ret = wasm.rynkclient_read_all_morses(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} index
     * @returns {Promise<MacroOp[]>}
     */
    read_macro(index) {
        const ret = wasm.rynkclient_read_macro(this.__wbg_ptr, index);
        return ret;
    }
    /**
     * @returns {Promise<void>}
     */
    reboot() {
        const ret = wasm.rynkclient_reboot(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {BehaviorConfig} config
     * @returns {Promise<void>}
     */
    set_behavior(config) {
        const ret = wasm.rynkclient_set_behavior(this.__wbg_ptr, config);
        return ret;
    }
    /**
     * @param {number} index
     * @param {Combo} config
     * @returns {Promise<void>}
     */
    set_combo(index, config) {
        const ret = wasm.rynkclient_set_combo(this.__wbg_ptr, index, config);
        return ret;
    }
    /**
     * @param {SetComboBulkRequest} request
     * @returns {Promise<void>}
     */
    set_combo_bulk(request) {
        const ret = wasm.rynkclient_set_combo_bulk(this.__wbg_ptr, request);
        return ret;
    }
    /**
     * @param {number} layer
     * @returns {Promise<void>}
     */
    set_default_layer(layer) {
        const ret = wasm.rynkclient_set_default_layer(this.__wbg_ptr, layer);
        return ret;
    }
    /**
     * @param {number} encoder_id
     * @param {number} layer
     * @param {EncoderAction} action
     * @returns {Promise<void>}
     */
    set_encoder(encoder_id, layer, action) {
        const ret = wasm.rynkclient_set_encoder(this.__wbg_ptr, encoder_id, layer, action);
        return ret;
    }
    /**
     * @param {number} index
     * @param {Fork} config
     * @returns {Promise<void>}
     */
    set_fork(index, config) {
        const ret = wasm.rynkclient_set_fork(this.__wbg_ptr, index, config);
        return ret;
    }
    /**
     * @param {number} layer
     * @param {number} row
     * @param {number} col
     * @param {KeyAction} action
     * @returns {Promise<void>}
     */
    set_key(layer, row, col, action) {
        const ret = wasm.rynkclient_set_key(this.__wbg_ptr, layer, row, col, action);
        return ret;
    }
    /**
     * @param {SetKeymapBulkRequest} request
     * @returns {Promise<void>}
     */
    set_keymap_bulk(request) {
        const ret = wasm.rynkclient_set_keymap_bulk(this.__wbg_ptr, request);
        return ret;
    }
    /**
     * @param {number} index
     * @param {Morse} config
     * @returns {Promise<void>}
     */
    set_morse(index, config) {
        const ret = wasm.rynkclient_set_morse(this.__wbg_ptr, index, config);
        return ret;
    }
    /**
     * @param {SetMorseBulkRequest} request
     * @returns {Promise<void>}
     */
    set_morse_bulk(request) {
        const ret = wasm.rynkclient_set_morse_bulk(this.__wbg_ptr, request);
        return ret;
    }
    /**
     * @param {StorageResetMode} mode
     * @returns {Promise<void>}
     */
    storage_reset(mode) {
        const ret = wasm.rynkclient_storage_reset(this.__wbg_ptr, mode);
        return ret;
    }
    /**
     * @param {number} slot
     * @returns {Promise<void>}
     */
    switch_ble_profile(slot) {
        const ret = wasm.rynkclient_switch_ble_profile(this.__wbg_ptr, slot);
        return ret;
    }
    /**
     * @returns {Promise<LockStatus>}
     */
    unlock_poll() {
        const ret = wasm.rynkclient_unlock_poll(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {Combo[]} configs
     * @returns {Promise<void>}
     */
    write_all_combos(configs) {
        const ptr0 = passArrayJsValueToWasm0(configs, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.rynkclient_write_all_combos(this.__wbg_ptr, ptr0, len0);
        return ret;
    }
    /**
     * @param {KeyAction[]} actions
     * @returns {Promise<void>}
     */
    write_all_keymap(actions) {
        const ptr0 = passArrayJsValueToWasm0(actions, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.rynkclient_write_all_keymap(this.__wbg_ptr, ptr0, len0);
        return ret;
    }
    /**
     * @param {Morse[]} configs
     * @returns {Promise<void>}
     */
    write_all_morses(configs) {
        const ptr0 = passArrayJsValueToWasm0(configs, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.rynkclient_write_all_morses(this.__wbg_ptr, ptr0, len0);
        return ret;
    }
    /**
     * Replace macro `index` with `ops`; the native method takes the ops by reference.
     * @param {number} index
     * @param {MacroOp[]} ops
     * @returns {Promise<void>}
     */
    write_macro(index, ops) {
        const val2 = +index;
        const ptr0 = passArrayJsValueToWasm0(ops, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.rynkclient_write_macro(this.__wbg_ptr, val2, ptr0, len0);
        return ret;
    }
}
if (Symbol.dispose) RynkClient.prototype[Symbol.dispose] = RynkClient.prototype.free;

/**
 * Every consumer-page key, in wire order.
 * @returns {ConsumerKey[]}
 */
export function all_consumer_keys() {
    const ret = wasm.all_consumer_keys();
    var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v1;
}

/**
 * Every HID keycode, in wire order.
 * @returns {HidKeyCode[]}
 */
export function all_hid_keycodes() {
    const ret = wasm.all_hid_keycodes();
    var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v1;
}

/**
 * Every system-control key, in wire order.
 * @returns {SystemControlKey[]}
 */
export function all_system_control_keys() {
    const ret = wasm.all_system_control_keys();
    var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v1;
}

/**
 * Handshake over an already-open JS link and return a client. The link is the
 * web transport's [`RynkDevice`], so the browser path uses the same connect
 * lifecycle as the native USB/BLE transports.
 * @param {any} link
 * @returns {Promise<RynkClient>}
 */
export function connect(link) {
    const ret = wasm.connect(link);
    return ret;
}

/**
 * Resolve the input route using the same rules as the firmware.
 * @param {ConnectionStatus} status
 * @returns {ConnectionType | undefined}
 */
export function decide_active_connection(status) {
    const ret = wasm.decide_active_connection(status);
    return ret;
}

/**
 * The raw byte behind each entry of [`all_hid_keycodes`], in the same order.
 *
 * The enum is not contiguous, so a host cannot recover a keycode's HID usage
 * from the list index.
 * @returns {Uint8Array}
 */
export function hid_keycode_values() {
    const ret = wasm.hid_keycode_values();
    var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v1;
}

export function init() {
    wasm.init();
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg_Error_02b8ce375795f720: function(arg0, arg1) {
            const ret = Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_Number_6570ac8c87e3ba49: function(arg0) {
            const ret = Number(arg0);
            return ret;
        },
        __wbg_String_8564e559799eccda: function(arg0, arg1) {
            const ret = String(arg1);
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_boolean_get_7667a6a5929bff55: function(arg0) {
            const v = arg0;
            const ret = typeof(v) === 'boolean' ? v : undefined;
            return isLikeNone(ret) ? 0xFFFFFF : ret ? 1 : 0;
        },
        __wbg___wbindgen_debug_string_ad5ded44070a42e5: function(arg0, arg1) {
            const ret = debugString(arg1);
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_in_0106b6095ecd49ed: function(arg0, arg1) {
            const ret = arg0 in arg1;
            return ret;
        },
        __wbg___wbindgen_is_function_93e4d34929e77742: function(arg0) {
            const ret = typeof(arg0) === 'function';
            return ret;
        },
        __wbg___wbindgen_is_object_ed9799f5886d009e: function(arg0) {
            const val = arg0;
            const ret = typeof(val) === 'object' && val !== null;
            return ret;
        },
        __wbg___wbindgen_is_string_df954406dca35efb: function(arg0) {
            const ret = typeof(arg0) === 'string';
            return ret;
        },
        __wbg___wbindgen_is_undefined_0f0b54445780118d: function(arg0) {
            const ret = arg0 === undefined;
            return ret;
        },
        __wbg___wbindgen_jsval_loose_eq_8058a41db59058e6: function(arg0, arg1) {
            const ret = arg0 == arg1;
            return ret;
        },
        __wbg___wbindgen_number_get_07fa39051e7de697: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'number' ? obj : undefined;
            getDataViewMemory0().setFloat64((arg0 >>> 0) + 8 * 1, isLikeNone(ret) ? 0 : ret, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, !isLikeNone(ret), true);
        },
        __wbg___wbindgen_string_get_034cf9622094c65b: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'string' ? obj : undefined;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_throw_5fdf39e2e70b75b3: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg__wbg_cb_unref_ab6f575739c988e0: function(arg0) {
            arg0._wbg_cb_unref();
        },
        __wbg_call_4073268fc3103920: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.call(arg1);
            return ret;
        }, arguments); },
        __wbg_call_7d3ce3f94da3e920: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.call(arg1, arg2);
            return ret;
        }, arguments); },
        __wbg_debug_3d9b16531ba6c68f: function(arg0) {
            console.debug(arg0);
        },
        __wbg_done_21a969b4bf5772fb: function(arg0) {
            const ret = arg0.done;
            return ret;
        },
        __wbg_entries_63e0d256603b0ad6: function(arg0) {
            const ret = Object.entries(arg0);
            return ret;
        },
        __wbg_error_73905380a1fcfef9: function(arg0) {
            console.error(arg0);
        },
        __wbg_error_757e9472f8410341: function(arg0, arg1) {
            let deferred0_0;
            let deferred0_1;
            try {
                deferred0_0 = arg0;
                deferred0_1 = arg1;
                console.error(getStringFromWasm0(arg0, arg1));
            } finally {
                wasm.__wbindgen_free(deferred0_0, deferred0_1, 1);
            }
        },
        __wbg_get_3725b6c1ab262b60: function() { return handleError(function (arg0, arg1) {
            const ret = Reflect.get(arg0, arg1);
            return ret;
        }, arguments); },
        __wbg_get_3cff25fa59904b7a: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_get_unchecked_c433d9bd21adda30: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_get_with_ref_key_fc601247060b7204: function(arg0, arg1) {
            const ret = arg0[arg1];
            return ret;
        },
        __wbg_info_78398fc01048d07f: function(arg0) {
            console.info(arg0);
        },
        __wbg_instanceof_ArrayBuffer_401a52be8adfc044: function(arg0) {
            let result;
            try {
                result = arg0 instanceof ArrayBuffer;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Uint8Array_12e63a09294277d5: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Uint8Array;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_isArray_be604e9114d2452d: function(arg0) {
            const ret = Array.isArray(arg0);
            return ret;
        },
        __wbg_isSafeInteger_8b0b3a47d09f29c7: function(arg0) {
            const ret = Number.isSafeInteger(arg0);
            return ret;
        },
        __wbg_iterator_216612e736f8115d: function() {
            const ret = Symbol.iterator;
            return ret;
        },
        __wbg_length_3ab5ad809ab3438d: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_length_6113f018ede03ea4: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_log_673a0f002bd55521: function(arg0) {
            console.log(arg0);
        },
        __wbg_new_057435f404eef6c3: function(arg0, arg1) {
            const ret = new Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_5171a2fe04949f0c: function(arg0) {
            const ret = new Uint8Array(arg0);
            return ret;
        },
        __wbg_new_5c129466051b228f: function() {
            const ret = new Object();
            return ret;
        },
        __wbg_new_60348465cee0d6ac: function() {
            const ret = new Array();
            return ret;
        },
        __wbg_new_bb74001155cb8ca8: function() {
            const ret = new Error();
            return ret;
        },
        __wbg_new_from_slice_1abb9b1d00a936ce: function(arg0, arg1) {
            const ret = new Uint8Array(getArrayU8FromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_typed_5626f04d075a71c3: function(arg0, arg1) {
            try {
                var state0 = {a: arg0, b: arg1};
                var cb0 = (arg0, arg1) => {
                    const a = state0.a;
                    state0.a = 0;
                    try {
                        return wasm_bindgen_99ddcd73d58bb187___convert__closures_____invoke___js_sys_f70d5e6c2e1bc8e8___Function_fn_wasm_bindgen_99ddcd73d58bb187___JsValue_____wasm_bindgen_99ddcd73d58bb187___sys__Undefined___js_sys_f70d5e6c2e1bc8e8___Function_fn_wasm_bindgen_99ddcd73d58bb187___JsValue_____wasm_bindgen_99ddcd73d58bb187___sys__Undefined_______true_(a, state0.b, arg0, arg1);
                    } finally {
                        state0.a = a;
                    }
                };
                const ret = new Promise(cb0);
                return ret;
            } finally {
                state0.a = 0;
            }
        },
        __wbg_next_36e14f37bad54402: function() { return handleError(function (arg0) {
            const ret = arg0.next();
            return ret;
        }, arguments); },
        __wbg_next_dd439279f17ec83f: function(arg0) {
            const ret = arg0.next;
            return ret;
        },
        __wbg_prototypesetcall_b166d12b7c89fd45: function(arg0, arg1, arg2) {
            Uint8Array.prototype.set.call(getArrayU8FromWasm0(arg0, arg1), arg2);
        },
        __wbg_queueMicrotask_9e73c5a742105aee: function(arg0) {
            const ret = arg0.queueMicrotask;
            return ret;
        },
        __wbg_queueMicrotask_b2213c44829576f6: function(arg0) {
            queueMicrotask(arg0);
        },
        __wbg_recv_418c0b9be42ead2d: function() { return handleError(function (arg0) {
            const ret = arg0.recv();
            return ret;
        }, arguments); },
        __wbg_resolve_d51a0e2292cabc19: function(arg0) {
            const ret = Promise.resolve(arg0);
            return ret;
        },
        __wbg_send_9e8303d5209bce57: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.send(arg1);
            return ret;
        }, arguments); },
        __wbg_set_8d34fee8070a4c9f: function(arg0, arg1, arg2) {
            arg0[arg1 >>> 0] = arg2;
        },
        __wbg_set_e4b9a833d288759a: function(arg0, arg1, arg2) {
            arg0[arg1] = arg2;
        },
        __wbg_set_name_92ce4afc118df2d5: function(arg0, arg1, arg2) {
            arg0.name = getStringFromWasm0(arg1, arg2);
        },
        __wbg_stack_575c4e0918581b9c: function(arg0, arg1) {
            const ret = arg1.stack;
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg_static_accessor_GLOBAL_47606f218b307e03: function() {
            const ret = typeof global === 'undefined' ? undefined : global;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_static_accessor_GLOBAL_THIS_22ac21ed1560b23a: function() {
            const ret = typeof globalThis === 'undefined' ? undefined : globalThis;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_static_accessor_SELF_b39968026d1b6fb3: function() {
            const ret = typeof self === 'undefined' ? undefined : self;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_static_accessor_WINDOW_f2f01d66551f7b80: function() {
            const ret = typeof window === 'undefined' ? undefined : window;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_then_422d77e2c6507bf1: function(arg0, arg1, arg2) {
            const ret = arg0.then(arg1, arg2);
            return ret;
        },
        __wbg_then_b17062cf4c443ea4: function(arg0, arg1) {
            const ret = arg0.then(arg1);
            return ret;
        },
        __wbg_value_f345d42ca4540d36: function(arg0) {
            const ret = arg0.value;
            return ret;
        },
        __wbg_warn_cf705b0450b1954e: function(arg0) {
            console.warn(arg0);
        },
        __wbindgen_generic_0000000000000001: function(arg0) {
            // Cast intrinsic for `Boolean -> Externref`.
            const ret = arg0 !== 0;
            return ret;
        },
        __wbindgen_generic_0000000000000002: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [Externref], shim_idx: 469, ret: Result(Unit), inner_ret: Some(Result(Unit)) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_99ddcd73d58bb187___convert__closures_____invoke___wasm_bindgen_99ddcd73d58bb187___JsValue__core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_99ddcd73d58bb187___JsError___true_);
            return ret;
        },
        __wbindgen_generic_0000000000000003: function(arg0) {
            // Cast intrinsic for `F64 -> Externref`.
            const ret = arg0;
            return ret;
        },
        __wbindgen_generic_0000000000000004: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_generic_0000000000000005: function(arg0) {
            // Cast intrinsic for `RustStruct { name: "RynkClient", unique_crate_identifier: "rynk-wasm-514eb7ab27f41c0d" } -> Externref`.
            const ret = RynkClient.__wrap(arg0);
            return ret;
        },
        __wbindgen_generic_0000000000000006: function(arg0) {
            // Cast intrinsic for `U16 -> Externref`.
            const ret = arg0;
            return ret;
        },
        __wbindgen_generic_0000000000000007: function(arg0) {
            // Cast intrinsic for `U8 -> Externref`.
            const ret = arg0;
            return ret;
        },
        __wbindgen_generic_0000000000000008: function(arg0, arg1) {
            var v0 = getArrayJsValueFromWasm0(arg0, arg1);
            wasm.__wbindgen_free(arg0, arg1 * 4, 4);
            // Cast intrinsic for `Vector(NamedExternref("Combo")) -> Externref`.
            const ret = v0;
            return ret;
        },
        __wbindgen_generic_0000000000000009: function(arg0, arg1) {
            var v0 = getArrayJsValueFromWasm0(arg0, arg1);
            wasm.__wbindgen_free(arg0, arg1 * 4, 4);
            // Cast intrinsic for `Vector(NamedExternref("KeyAction")) -> Externref`.
            const ret = v0;
            return ret;
        },
        __wbindgen_generic_000000000000000a: function(arg0, arg1) {
            var v0 = getArrayJsValueFromWasm0(arg0, arg1);
            wasm.__wbindgen_free(arg0, arg1 * 4, 4);
            // Cast intrinsic for `Vector(NamedExternref("MacroOp")) -> Externref`.
            const ret = v0;
            return ret;
        },
        __wbindgen_generic_000000000000000b: function(arg0, arg1) {
            var v0 = getArrayJsValueFromWasm0(arg0, arg1);
            wasm.__wbindgen_free(arg0, arg1 * 4, 4);
            // Cast intrinsic for `Vector(NamedExternref("Morse")) -> Externref`.
            const ret = v0;
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./rynk_wasm_bg.js": import0,
    };
}

function wasm_bindgen_99ddcd73d58bb187___convert__closures_____invoke___wasm_bindgen_99ddcd73d58bb187___JsValue__core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_99ddcd73d58bb187___JsError___true_(arg0, arg1, arg2) {
    const ret = wasm.wasm_bindgen_99ddcd73d58bb187___convert__closures_____invoke___wasm_bindgen_99ddcd73d58bb187___JsValue__core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_99ddcd73d58bb187___JsError___true_(arg0, arg1, arg2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

function wasm_bindgen_99ddcd73d58bb187___convert__closures_____invoke___js_sys_f70d5e6c2e1bc8e8___Function_fn_wasm_bindgen_99ddcd73d58bb187___JsValue_____wasm_bindgen_99ddcd73d58bb187___sys__Undefined___js_sys_f70d5e6c2e1bc8e8___Function_fn_wasm_bindgen_99ddcd73d58bb187___JsValue_____wasm_bindgen_99ddcd73d58bb187___sys__Undefined_______true_(arg0, arg1, arg2, arg3) {
    wasm.wasm_bindgen_99ddcd73d58bb187___convert__closures_____invoke___js_sys_f70d5e6c2e1bc8e8___Function_fn_wasm_bindgen_99ddcd73d58bb187___JsValue_____wasm_bindgen_99ddcd73d58bb187___sys__Undefined___js_sys_f70d5e6c2e1bc8e8___Function_fn_wasm_bindgen_99ddcd73d58bb187___JsValue_____wasm_bindgen_99ddcd73d58bb187___sys__Undefined_______true_(arg0, arg1, arg2, arg3);
}

const RynkClientFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_rynkclient_free(ptr, 1));

function addToExternrefTable0(obj) {
    const idx = wasm.__externref_table_alloc();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

const CLOSURE_DTORS = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(state => wasm.__wbindgen_destroy_closure(state.a, state.b));

function debugString(val) {
    switch (typeof val) {
        // primitive types
        case 'number':
        case 'boolean':
        case 'undefined':
        return `${val}`;
        case 'string':
        return JSON.stringify(val);
        case 'bigint':
        return `${val}n`;
        case 'symbol':
        return val.description !== undefined
            ? `Symbol(${val.description})`
            : 'Symbol';
        case 'function':
        return typeof val.name === 'string' && val.name !== ''
            ? `Function(${val.name})`
            : 'Function';
        case 'object': {
            if (val === null) {
                return 'null';
            }
            // objects
            if (Array.isArray(val)) {
                return '[' + Array.from(val, debugString).join(', ') + ']';
            }
            // errors
            if (val instanceof Error) {
                return `${val.name}: ${val.message}\n${val.stack}`;
            }

            const toStringOutput = toString.call(val);
            // Test for built-in
            const className = /\[object ([^\]]+)\]/.exec(toStringOutput)?.[1];

            // Failed to match the standard '[object ClassName]'
            if (className === undefined) {
                return toStringOutput;
            }
            if (className === 'Object') {
                // we're a user defined class or Object
                // JSON.stringify avoids problems with cycles, and is generally much
                // easier than looping through ownProperties of `val`.
                try {
                    return 'Object(' + JSON.stringify(val) + ')';
                } catch (_) {
                    return 'Object';
                }
            }
            // TODO we could test for more things here, like `Set`s and `Map`s.
            return className;
        }
        // Per MDN: 'This list of values is exhaustive.'
        // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof#description
    }
}

function getArrayJsValueFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    const mem = getDataViewMemory0();
    const result = [];
    for (let i = ptr; i < ptr + 4 * len; i += 4) {
        result.push(wasm.__wbindgen_externrefs.get(mem.getUint32(i, true)));
    }
    wasm.__externref_drop_slice(ptr, len);
    return result;
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    if (len <= 12) {
        const mem = getUint8ArrayMemory0();
        const end = ptr + len;
        let str = '';
        let i = ptr;
        for (; i + 4 <= end; i += 4) {
            const a = mem[i], b = mem[i + 1], c = mem[i + 2], d = mem[i + 3];
            if ((a | b | c | d) > 0x7F) break;
            str += String.fromCharCode(a, b, c, d);
        }
        for (; i < end; i++) {
            if (mem[i] > 0x7F) break;
            str += String.fromCharCode(mem[i]);
        }
        if (i === end) return str;
    }
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm.__wbindgen_exn_store(idx);
        return null;
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function makeMutClosure(arg0, arg1, f) {
    const state = { a: arg0, b: arg1, cnt: 1 };
    const real = (...args) => {

        // First up with a closure we increment the internal reference
        // count. This ensures that the Rust closure environment won't
        // be deallocated while we're invoking it.
        state.cnt++;
        const a = state.a;
        state.a = 0;
        try {
            return f(a, state.b, ...args);
        } finally {
            state.a = a;
            real._wbg_cb_unref();
        }
    };
    real._wbg_cb_unref = () => {
        if (--state.cnt === 0) {
            wasm.__wbindgen_destroy_closure(state.a, state.b);
            state.a = 0;
            CLOSURE_DTORS.unregister(state);
        }
    };
    CLOSURE_DTORS.register(real, state, state);
    return real;
}

function passArrayJsValueToWasm0(array, malloc) {
    const ptr = malloc(array.length * 4, 4) >>> 0;
    for (let i = 0; i < array.length; i++) {
        const add = addToExternrefTable0(array[i]);
        getDataViewMemory0().setUint32(ptr + 4 * i, add, true);
    }
    WASM_VECTOR_LEN = array.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedDataViewMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('rynk_wasm_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };

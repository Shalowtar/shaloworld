---
title: 'SparkCTF week4 · wxapkg'
summary: '小程序包 wxapkg 的逆向：wedecode 解包后 index.js 校验格式，真正的判定藏在 check.wasm 里 —— 逐字节等式加一段 FNV-1a 的 3 字节爆破。'
category: Reverse
subcategories: ['SparkCTF2026', 'week4']
event: SparkCTF2026
tags: ['逆向', '微信小程序', 'wasm', 'SparkCTF2026']
tools: ['wedecode', 'wasm-decompile']
publishedAt: 2026-12-18T18:35:00+08:00
---

 一个wxapkg的逆向

***

## 分析

这是一个wxapkg文件，先对其进行解包

通过wedecode对文件进行解包，得到了一些文件

定位到两个关键的文件`check.wasm`和`index.js`

`index.js`

```js
Page({
  data: { token: '', result: 'Enter the receipt token.' },

  onInput(event) {
    this.setData({ token: event.detail.value });
  },

  async onVerify() {
    const text = this.data.token;
    if (text.length !== 30 || text.slice(0, 5) !== 'flag{' || text[29] !== '}') {
      this.setData({ result: 'Receipt rejected.' });
      return;
    }

    const bytes = new Uint8Array(24);
    for (let i = 0; i < 24; i++) {
      const code = text.charCodeAt(i + 5);
      if (code < 33 || code > 126) {
        this.setData({ result: 'Receipt rejected.' });
        return;
      }
      bytes[i] = code;
    }

    try {
      const loaded = await WXWebAssembly.instantiate('/wasm/check.wasm', {});
      const instance = loaded.instance || loaded;
      const pointer = instance.exports.input_ptr();
      new Uint8Array(instance.exports.memory.buffer, pointer, 24).set(bytes);

      // Three candidate bytes are passed to the WASM function as one value.
      const packed = (bytes[12] << 16) | (bytes[13] << 8) | bytes[14];
      const accepted = instance.exports.check(pointer, 24, packed);
      this.setData({ result: accepted ? 'Receipt accepted.' : 'Receipt rejected.' });
    } catch (error) {
      this.setData({ result: 'Receipt service unavailable.' });
    }
  }
});
```

可以看到格式校验和check调用校验，这个就是主逻辑，传入了几个参数到check，并且单独传入了输入的三个字节组成的数据，最后要满足accepted的返回值是1

`check.wasm`反编译

```c
export memory memory(initial: 2, max: 2);

global g_a:int = 66624;
export global dso_handle:int = 1024;
export global data_end:int = 1080;
export global global_base:int = 1024;
export global heap_base:int = 66624;
export global memory_base:int = 0;
export global table_base:int = 1;

export table indirect_function_table:funcref(min: 1, max: 1);

data d_a(offset: 1024) =
"k\0d\83\a3\b4\a1\8a\fe\d2\baj\7f\00\00\00\84p=N\c5\9e\cc\ed\c6";


export function wasm_call_ctors() {
}

export function input_ptr():int {
  return 1056
}

export function check(a:int, b:int, c:int):int {
  var d:int = 0;
  if (a != 1056) goto B_a;
  if (b != 24) goto B_a;
  d = 0;
  a = 0;
  loop L_b {
    b = a / 5;
    var e:int = (a + 1056)[0]:ubyte;
    if ((e + -127 & 255) < 162) goto B_a;
    if (a + -12 < 3) goto B_c;
    if (
      (a + 1024)[0]:ubyte !=
      (a * 11 +
       ((e = e ^ a * 29 + 109) << ((b = a + b * -5) + 1 & 7) |
        (e & 255) >> ((b ^ -1) & 7)) +
       55 &
       255)) goto B_a;
    label B_c:
    a = a + 1;
    if (a != 24) continue L_b;
  }
  d = 0;
  a = 16;
  if (
    ((0[1069]:ubyte << 8 | 0[1068]:ubyte << 16) | 0[1070]:ubyte) != c) goto B_a;
  b = -2128831035;
  loop L_d {
    b = ((c >> a & 255) ^ b) * 16777619;
    a = a + -8;
    if (a != -8) continue L_d;
  }
  d = b == -393385160;
  label B_a:
  return d;
}
```

这里可以看到，要满足返回值是1，需要通过两个校验，否则返回都是0

第一个校验，24字节逐字节校验，跳过了a=12，13，14这三个

第二个校验，用a=12，13，14这三个字节组合的数据进行校验

## 解密

```py
K = b"k\x0d\x83\xa3\xb4\xa1\x8a\xfe\xd2\xba\x6a\x7f\x00\x00\x00\x84\x70\x3d\x4e\xc5\x9e\xcc\xed\xc6"
M = 0xFFFFFFFF
P = 0x01000193


def ror8(x, s):
    return ((x >> s) | (x << (8 - s))) & 0xFF


body = bytearray(24)

# 21 个字节：等式直接反解
for i in range(24):
    if i in (12, 13, 14):
        continue
    v = ror8((K[i] - 11 * i - 55) & 0xFF, ((i % 5) + 1) & 7)
    body[i] = v ^ ((29 * i + 109) & 0xFF)

# 3 个字节：FNV-1a 暴力
for b12 in range(33, 127):
    for b13 in range(33, 127):
        for b14 in range(33, 127):
            h = 0x811C9DC5
            for b in (b12, b13, b14):
                h = ((h ^ b) * P) & M
            if h == 0xE88D6B38:
                body[12], body[13], body[14] = b12, b13, b14

print("flag{" + body.decode() + "}")
```

输出

```
flag{wxapkg_wasm_hunt_3bytes!}
```

***

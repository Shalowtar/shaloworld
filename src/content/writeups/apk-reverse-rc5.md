---
title: '一个 Apk 逆向'
summary: '长度卡 16 字节，Java 层先过一遍 RC5，native 层再做两轮带密钥表扰动的异或，逐层反推回明文。'
category: Reverse
subcategories: ['其他']
tags: ['逆向', 'Android', 'APK', 'RC5']
tools: ['jadx', 'IDA', 'Android 模拟器']
publishedAt: 2026-12-18T18:40:00+08:00
---

## 分析

在模拟器里面运行程序，找信息

![屏幕截图 2026-12-17 022803](/images/apk-reverse-rc5-01.png)

然后在jadx里面搜索`length wrong`，进而定位到`MainActivity`

关键代码

```java
public native int eencode(byte[] bArr, int i);
String s = et_text.getText().toString();
                int length = s.length();
                if (length != 16) {
                    Toast.makeText(MainActivity.this, "length wrong", 1).show();
                    return;
                }
                byte[] s_encode = encode.en(s);
                int check = MainActivity.this.eencode(s_encode, length);
                if (check == 1) {
                    Toast.makeText(MainActivity.this, "success", 1).show();
                } else {
                    Toast.makeText(MainActivity.this, "wrong", 1).show();
                }
```

长度限制16字节，两层加密，第一层

`encode`RC5加密

```java
package com.dex.crazyencode;

import java.nio.ByteBuffer;
import java.util.Arrays;

/* JADX INFO: loaded from: classes4.dex */
public class encode {
    private static final int B = 16;
    private static final int P = -1209970333;
    private static final int Q = -1640531527;
    private static final int R = 12;
    private static final int T = 26;
    private static final int W = 32;
    private int[] S = new int[26];

    public static byte[] en(String args) {
        encode rc5 = new encode();
        byte[] key = new byte[16];
        Arrays.fill(key, (byte) 34);
        rc5.keyExpansion(key);
        byte[] ciphertext = rc5.encrypt(args.getBytes());
        System.out.println("Encrypted: " + bytesToHex(ciphertext));
        return ciphertext;
    }

    public void keyExpansion(byte[] key) {
        int[] L = new int[4];
        for (int i = 0; i < L.length; i++) {
            L[i] = ByteBuffer.wrap(key, i * 4, 4).getInt();
        }
        this.S[0] = P;
        for (int i2 = 1; i2 < 26; i2++) {
            int[] iArr = this.S;
            iArr[i2] = iArr[i2 - 1] + Q;
        }
        int A = 0;
        int B2 = 0;
        int i3 = 0;
        int j = 0;
        int v = Math.max(L.length, 26) * 3;
        for (int s = 0; s < v; s++) {
            int[] iArr2 = this.S;
            int iRotateLeft = rotateLeft(iArr2[i3] + A + B2, 3);
            iArr2[i3] = iRotateLeft;
            A = iRotateLeft;
            int iRotateLeft2 = rotateLeft(L[j] + A + B2, A + B2);
            L[j] = iRotateLeft2;
            B2 = iRotateLeft2;
            i3 = (i3 + 1) % 26;
            j = (j + 1) % L.length;
        }
    }

    public byte[] encrypt(byte[] plaintext) {
        int n = ((plaintext.length + 7) / 8) * 8;
        byte[] paddedPlaintext = Arrays.copyOf(plaintext, n);
        ByteBuffer buffer = ByteBuffer.wrap(paddedPlaintext);
        ByteBuffer output = ByteBuffer.allocate(n);
        while (buffer.remaining() > 0) {
            int A = buffer.getInt();
            int B2 = buffer.getInt();
            int[] iArr = this.S;
            int A2 = A + iArr[0];
            int B3 = B2 + iArr[1];
            for (int i = 1; i <= 12; i++) {
                A2 = rotateLeft(A2 ^ B3, B3) + this.S[i * 2];
                B3 = rotateLeft(B3 ^ A2, A2) + this.S[(i * 2) + 1];
            }
            output.putInt(A2);
            output.putInt(B3);
        }
        return output.array();
    }

    public byte[] decrypt(byte[] ciphertext) {
        ByteBuffer buffer = ByteBuffer.wrap(ciphertext);
        ByteBuffer output = ByteBuffer.allocate(ciphertext.length);
        while (buffer.remaining() > 0) {
            int A = buffer.getInt();
            int B2 = buffer.getInt();
            for (int i = 12; i > 0; i--) {
                B2 = rotateRight(B2 - this.S[(i * 2) + 1], A) ^ A;
                A = rotateRight(A - this.S[i * 2], B2) ^ B2;
            }
            int[] iArr = this.S;
            int B3 = B2 - iArr[1];
            output.putInt(A - iArr[0]);
            output.putInt(B3);
        }
        return output.array();
    }

    private int rotateLeft(int x, int y) {
        return (x << (y & 31)) | (x >>> (32 - (y & 31)));
    }

    private int rotateRight(int x, int y) {
        return (x >>> (y & 31)) | (x << (32 - (y & 31)));
    }

    private static String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) {
            sb.append(String.format("%02x", Byte.valueOf(b)));
        }
        return sb.toString();
    }
}
```

decrypto也在里面

第二层，native层，找到so文件，用ida分析

```c
__int64 __fastcall JNI_OnLoad(_JavaVM *a1)
{
  __int64 Class; // [rsp+10h] [rbp-30h]
  _JNIEnv *v4[2]; // [rsp+30h] [rbp-10h] BYREF

  v4[1] = (_JNIEnv *)__readfsqword(0x28u);
  if ( (unsigned int)_JavaVM::GetEnv(this: a1, a2: (void **)v4, a3: 65542) != 0 )
  {
    __android_log_print(a1: 4, a2: "native-lib.cpp", a3: "faile");
    return (unsigned int)-1;
  }
  else
  {
    Class = _JNIEnv::FindClass(this: v4[0], a2: mainactivity_class_name);// "com/dex/crazyencode/MainActivity"
    if ( (unsigned int)_JNIEnv::RegisterNatives(
                         a1: v4[0],
                         a2: Class,
                         a3: off_472A0,             // "stringFromJNI"
                         a4: 2) != 0 )
      __android_log_print(a1: 4, a2: "native-lib.cpp", a3: "faile");
    else
      __android_log_print(a1: 4, a2: "native-lib.cpp", a3: "success");
    return 65542;
  }
}
```

通过`off_472A0`定位到`sub_1FF14`和`sub_1FFCE`，前一个没什么用

`sub_1FFCE`可以看到，先加密两轮，再与密文进行比较

```c
__int64 __fastcall sub_1FFCE(__int64 a1, __int64 a2, __int64 a3, unsigned int a4)
{
  int i_1; // eax
  int j; // [rsp+8h] [rbp-E8h]
  int i; // [rsp+Ch] [rbp-E4h]
  unsigned int *s_1; // [rsp+10h] [rbp-E0h]
  _QWORD v13[4]; // [rsp+40h] [rbp-B0h]
  _BYTE s[136]; // [rsp+60h] [rbp-90h] BYREF
  unsigned __int64 v15; // [rsp+E8h] [rbp-8h]

  v15 = __readfsqword(0x28u);
  memset(s, c: 0, n: 0x80u);
  v13[0] = 0xF72878D28698F9ADLL;
  v13[1] = 0x336632ADC59143EELL;
  v13[2] = 0x60D03868C03068F9LL;
  v13[3] = 0x606160D26060D038LL;
  _JNIEnv::GetByteArrayRegion(a1, a2: a3, a3: 0, a4, a5: s);
  s_1 = (unsigned int *)s;
  for ( i = 0; i < 2; ++i )
  {
    i_1 = i;
    sub_1F110(a1: s_1, a2: i_1);
    s_1 += 4;
  }
  for ( j = 0; j < (int)(2 * a4); ++j )
  {
    if ( s[j] != *((_BYTE *)v13 + j) )
      return 0;
  }
  return 1;
}
```

`sub_1F110`异或加密

```c
unsigned __int64 __fastcall sub_1F110(unsigned int *s, unsigned __int64 i)
{
  unsigned int *v2; // rax
  int k; // [rsp+14h] [rbp-4Ch]
  int *v5; // [rsp+18h] [rbp-48h]
  int j; // [rsp+24h] [rbp-3Ch]
  int v8; // [rsp+3Ch] [rbp-24h] BYREF
  _BYTE v9[24]; // [rsp+40h] [rbp-20h]
  unsigned __int64 v10; // [rsp+58h] [rbp-8h]

  v10 = __readfsqword(0x28u);
  v9[1] = i ^ 0x24;
  v9[0] = i ^ 0x6A;
  v9[8] = i ^ 0x1A;
  v9[2] = i ^ 0x35;
  v9[9] = i ^ 0x8D;
  v9[3] = i ^ 0x23;
  v9[11] = i ^ 0x9A;
  v9[4] = i ^ 0xCA;
  v9[5] = i ^ 0x4B;
  v9[6] = i ^ 0x21;
  v9[7] = i ^ 0x35;
  v9[10] = i ^ 0x91;
  v9[12] = i ^ 0x2C;
  v9[13] = i ^ 0xC2;
  v9[14] = i ^ 0x92;
  v9[15] = i ^ 7;
  for ( j = 0; j < 4; ++j )
  {
    v5 = &v8;
    v8 = *s ^ i;
    for ( k = 0; k < 4; ++k )
    {
      v5 = (int *)((char *)v5 + 1);
      *((_BYTE *)v5 - 1) ^= v9[15 - (((unsigned __int8)j + (unsigned __int8)k) & 0xF)]
                          | ((unsigned __int8)k << k)
                          | k
                          | 4;
    }
    v2 = s++;
    *v2 = ~(_DWORD)i ^ v8;
  }
  return __readfsqword(0x28u);
}
```

## 解密

native层

```py
M32 = 0xFFFFFFFF
TARGET = bytes.fromhex("ADF99886D27828F7EE4391C5AD326633F96830C06838D06038D06060D2606160")
CONSTS = [0x6A,0x24,0x35,0x23,0xCA,0x4B,0x21,0x35,0x1A,0x8D,0x91,0x9A,0x2C,0xC2,0x92,0x07]
KMASK  = [0x04,0x07,0x0E,0x1F]
def build_M(i):
    v9 = [c ^ i for c in CONSTS]
    return [[v9[15-((j+k)&0xF)] | KMASK[k] for k in range(4)] for j in range(4)]
def native_inv(block, i):
    M, out = build_M(i), bytearray()
    for j in range(4):
        y = int.from_bytes(block[4*j:4*j+4], "little")
        v8 = (y ^ (~i & M32)) & M32
        b = bytearray(v8.to_bytes(4, "little"))
        for k in range(4):
            b[k] ^= M[j][k]
        x = (int.from_bytes(b, "little") ^ i) & M32
        out += x.to_bytes(4, "little")
    return bytes(out)
print(native_inv(TARGET[0:16], 0).hex())
print(native_inv(TARGET[16:32], 1).hex())
```

输出

```
5591a946bb40f997d793f0a57e520653
00000000000000000000000000000000
```

java层

```py
M32 = 0xFFFFFFFF
P = 0xB7E15163
Q = 0x9E3779B9
ROUNDS = 12
T = 26

CT = bytes.fromhex("5591a946bb40f997d793f0a57e520653")
KEY = bytes([0x22] * 16)


def rotl(x, n):
    n &= 31
    return ((x << n) | (x >> (32 - n))) & M32


def rotr(x, n):
    n &= 31
    return ((x >> n) | (x << (32 - n))) & M32


def key_schedule(key):
    L = [int.from_bytes(key[4 * i:4 * i + 4], "big") for i in range(4)]
    S = [0] * T
    S[0] = P
    for i in range(1, T):
        S[i] = (S[i - 1] + Q) & M32
    A = 0
    B = 0
    i = 0
    j = 0
    for _ in range(3 * max(4, T)):
        S[i] = rotl((S[i] + A + B) & M32, 3)
        A = S[i]
        L[j] = rotl((L[j] + A + B) & M32, A + B)
        B = L[j]
        i = (i + 1) % T
        j = (j + 1) % 4
    return S


def rc5_decrypt(ct, key):
    S = key_schedule(key)
    out = bytearray()
    for off in range(0, len(ct), 8):
        A = int.from_bytes(ct[off:off + 4], "big")
        B = int.from_bytes(ct[off + 4:off + 8], "big")
        for i in range(ROUNDS, 0, -1):
            B = rotr((B - S[2 * i + 1]) & M32, A) ^ A
            A = rotr((A - S[2 * i]) & M32, B) ^ B
        A = (A - S[0]) & M32
        B = (B - S[1]) & M32
        out += A.to_bytes(4, "big") + B.to_bytes(4, "big")
    return bytes(out)


pt = rc5_decrypt(CT, KEY).rstrip(b"\x00")
print(pt.decode())
```

输出

```
flag{52a81bHvEf}
```

***

## 总结

纯静态一层层剥开，没有其他干扰

主要就在于看代码了

***

就这样吧

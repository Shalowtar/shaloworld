---
title: 'SparkCTF · Apk'
summary: 'SparkCTF 的 APK 三连：纯 Java 层的置换加异或、JNI 静态注册里的循环移位、JNI 动态注册里的 SM4-CBC，三种壳一层层剥。'
category: Reverse
subcategories: ['SparkCTF2026']
event: SparkCTF2026
tags: ['逆向', 'Android', 'APK', 'SparkCTF2026']
tools: ['jadx', 'IDA', 'Android 模拟器']
publishedAt: 2026-12-18T18:30:00+08:00
---

apk系列的逆向学习

***

## 一、week1 lajitong

### 分析

拿到文件，使用jadx打开，在资源文件里面找到两个文件

1.sorting_mask.txt

`B1nKey`

2.sorting_order.txt

`5 12 19 2 9 16 23 6 13 20 3 10 17 0 7 14 21 4 11 18 1 8 15 22`

猜测分别为密钥和置换表，通过ctrl+shift+f，搜索密文文件名，定位到`BinVerifier`

代码如下

```
package org.galactic.aftercare.bin;

import android.content.res.AssetManager;
import android.util.Base64;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

/* JADX INFO: loaded from: classes.dex */
public final class BinVerifier {
    private static final int BODY_LENGTH = 24;
    private static final String TARGET = "IVQHKgkWY1AdJRZJMEUAFAIRNEUcFBZY";
    private final byte[] mask;
    private final int[] order;

    public BinVerifier(AssetManager assetManager) throws IOException {
        String[] strArrSplit = readAsset(assetManager, "sorting_order.txt").trim().split("\\s+");
        if (strArrSplit.length != 24) {
            throw new IOException("Invalid sorting table");
        }
        this.order = new int[24];
        boolean[] zArr = new boolean[24];
        for (int i = 0; i < 24; i++) {
            try {
                int i2 = Integer.parseInt(strArrSplit[i]);
                if (i2 < 0 || i2 >= 24 || zArr[i2]) {
                    throw new IOException("Invalid sorting table");
                }
                zArr[i2] = true;
                this.order[i] = i2;
            } catch (NumberFormatException e) {
                throw new IOException("Invalid sorting table", e);
            }
        }
        byte[] bytes = readAsset(assetManager, "sorting_mask.txt").trim().getBytes(StandardCharsets.US_ASCII);
        this.mask = bytes;
        if (bytes.length == 0) {
            throw new IOException("Empty sorting mask");
        }
    }

    private static String readAsset(AssetManager assetManager, String str) throws IOException {
        StringBuilder sb = new StringBuilder();
        BufferedReader bufferedReader = new BufferedReader(new InputStreamReader(assetManager.open(str), StandardCharsets.UTF_8));
        while (true) {
            try {
                String line = bufferedReader.readLine();
                if (line == null) {
                    bufferedReader.close();
                    return sb.toString();
                }
                sb.append(line);
                sb.append('\n');
            } catch (Throwable th) {
                try {
                    bufferedReader.close();
                } catch (Throwable th2) {
                    th.addSuppressed(th2);
                }
                throw th;
            }
        }
    }

    public boolean check(String str) {
        if (str == null || str.length() != 30 || !str.startsWith("flag{") || !str.endsWith("}")) {
            return false;
        }
        String strSubstring = str.substring(5, str.length() - 1);
        for (int i = 0; i < strSubstring.length(); i++) {
            if (strSubstring.charAt(i) < '!' || strSubstring.charAt(i) > '~') {
                return false;
            }
        }
        byte[] bytes = strSubstring.getBytes(StandardCharsets.US_ASCII);
        byte[] bArr = new byte[24];
        for (int i2 = 0; i2 < 24; i2++) {
            byte b = bytes[this.order[i2]];
            byte[] bArr2 = this.mask;
            bArr[i2] = (byte) (b ^ bArr2[i2 % bArr2.length]);
        }
        return TARGET.equals(Base64.encodeToString(bArr, 2));
    }
}
```

`check`清晰地写出了检验逻辑

往前对应，

```java
 byte[] bytes = readAsset(assetManager, "sorting_mask.txt").trim().getBytes(StandardCharsets.US_ASCII);
 this.mask = bytes
byte[] bArr2 = this.mask
```

`bArr[]`对应密钥

```java
 String[] strArrSplit = readAsset(assetManager, "sorting_order.txt").trim().split("\\s+");
int i2 = Integer.parseInt(strArrSplit[i]);
 this.order[i] = i2;
byte b = bytes[this.order[i2]];
```

`b`对应了置换表

处理方式，置换+异或+编码

```java
bArr[i2] = (byte) (b ^ bArr2[i2 % bArr2.length]);
return TARGET.equals(Base64.encodeToString(bArr, 2));
```

比对密文

`"IVQHKgkWY1AdJRZJMEUAFAIRNEUcFBZY";`

***

### 解密

```python
import base64
target="IVQHKgkWY1AdJRZJMEUAFAIRNEUcFBZY"
key=b"B1nKey"
change=[5,12,19,2,9,16,23,6,13,20,3,10,17,0,7,14,21,4,11,18,1,8,15,22]
b=bytearray(24)
encode=base64.b64decode(target)
for i in range(24):
    b[change[i]]=encode[i]^key[i%len(key)]
print("flag{"+b.decode()+"}")
```

输出

```
flag{trashcan_l0ves_sorting!!}
```

***

## 二、week2 herta.desk

### 分析

在模拟器里面运行程序，寻找字符串进行利用

![屏幕截图 2026-12-16 211212](/images/sparkctf-apk-01.png)

通过下面的字符串，在jadx里面定位

```java
<string name="rejected">The workshop rejected your ticket. Another spin?</string>
```

进而通过`rejected`定位到`MainAcitivity`

```java
this.accepted = TicketVerifier.check(this.tokenInput.getText().toString());
```

进而定位到`check`

```java
package org.galactic.aftercare.herta;

import java.nio.charset.StandardCharsets;

/* JADX INFO: loaded from: classes.dex */
public final class TicketVerifier {
    private static final int[] ORDER = {7, 12, 17, 22, 3, 8, 13, 18, 23, 4, 9, 14, 19, 0, 5, 10, 15, 20, 1, 6, 11, 16, 21, 2};

    private TicketVerifier() {
    }

    public static boolean check(String str) {
        if (str == null || str.length() != 30 || !str.startsWith("flag{") || !str.endsWith("}")) {
            return false;
        }
        String strSubstring = str.substring(5, 29);
        for (int i = 0; i < 24; i++) {
            char cCharAt = strSubstring.charAt(i);
            if (cCharAt < '!' || cCharAt > '~') {
                return false;
            }
        }
        byte[] bytes = strSubstring.getBytes(StandardCharsets.US_ASCII);
        byte[] bArr = new byte[24];
        for (int i2 = 0; i2 < 24; i2++) {
            bArr[i2] = bytes[ORDER[i2]];
        }
        return NativeDesk.verifyTicket(bArr);
    }
}
```

进行了一个置换的操作

进到`NativeDesk`

```java
package org.galactic.aftercare.herta;

/* JADX INFO: loaded from: classes.dex */
public final class NativeDesk {
    public static native boolean verifyTicket(byte[] bArr);

    static {
        System.loadLibrary("maintenance");
    }

    private NativeDesk() {
    }
}
```

链接到了so文件里面，找到so文件，进入ida分析

找到核心代码

```c
for ( i = 0; i < 24; ++i )
    {
      if ( (unsigned __int8)sub_810(a1: 3 * (unsigned __int8)i + (aH3rtakey[i & 7] ^ v8[i]), n2: 2) != byte_510[i] )
        return 0;
    }
    return 1;
  }
  else
  {
    return 0;
  }
}
```

进行了一个逐字节异或密钥并且逐字节比较的操作

`sub_810`

```c
__int64 __fastcall sub_810(unsigned __int8 a1, char n2)
{
  return (unsigned __int8)((a1 << (8 - n2)) | ((int)a1 >> n2));
}
```

进行了一个循环右移的操作

密钥`H3rTaKey`

```
48 33 72 54 61 4B 65 79 
```

密文`byte_510`

```
0E 57 87 11 48 4C 47 0B 
D5 5B 8E 50 0B 92 19 CD 
D5 E7 DD 18 9E D4 53 14
```

则把密文逐字节循环左移两位，再减去3*i，与索引的密钥异或，然后置换回去

### 解密

```python
ORDER = [7, 12, 17, 22, 3, 8, 13, 18, 23, 4, 9, 14, 19, 0, 5, 10,15, 20, 1, 6, 11, 16, 21, 2]
KEY = b"H3rTaKey"
T = bytes.fromhex("0e578711484c470bd55b8e500b9219cdd5e7dd189ed45314")
def rol(x, n):
    return ((x << n) | (x >> (8 - n))) & 0xff
f = bytearray(24)
for i in range(24):
    f[ORDER[i]] = ((rol(T[i], 2) - 3 * i) & 0xff) ^ KEY[i & 7]
print("flag{" + f.decode() + "}")
```

输出

```
flag{h3rta_spins_into_jni_now}
```

***

## 三、week3 silverwolf

### 分析

还是在模拟器里面先运行，看能不能找到什么线索

![屏幕截图 2026-12-16 231020](/images/sparkctf-apk-02.png)

然后在jadx里面打开程序，搜索这个字符串，找到`rejected`，再通过`rejected`定位到`MainActivity`，然后找到`check`

```java
public static boolean check(String str) {
        if (str == null || str.length() != 30 || !str.startsWith("flag{") || !str.endsWith("}")) {
            return false;
        }
        String strSubstring = str.substring(5, 29);
        for (int i = 0; i < 24; i++) {
            char cCharAt = strSubstring.charAt(i);
            if (cCharAt < '!' || cCharAt > '~') {
                return false;
            }
        }
        byte[] bytes = strSubstring.getBytes(StandardCharsets.US_ASCII);
        byte[] bArr = new byte[24];
        for (int i2 = 0; i2 < 24; i2++) {
            bArr[i2] = bytes[(i2 + 5) % 24];
        }
        return NativeDesk.verifyTicket(bArr);
```

进行了一个置换的操作，然后进到Native层

找到so文件，在ida里面进行分析

```c
__int64 __fastcall JNI_OnLoad(__int64 a1)
{
  __int64 v2; // [rsp+10h] [rbp-30h]
  _QWORD v4[2]; // [rsp+30h] [rbp-10h] BYREF

  v4[1] = __readfsqword(0x28u);
  if ( (*(unsigned int (__fastcall **)(__int64, _QWORD *, __int64))(*(_QWORD *)a1 + 48LL))(a1, a2: v4, a3: 65542) != 0 )
  {
    return (unsigned int)-1;
  }
  else
  {
    v2 = (*(__int64 (__fastcall **)(_QWORD, const char *))(*(_QWORD *)v4[0] + 48LL))(
           a1: v4[0],
           a2: "org/galactic/aftercare/wolf/NativeDesk");
    if ( v2 != 0
      && (*(unsigned int (__fastcall **)(_QWORD, __int64, char **, __int64))(*(_QWORD *)v4[0] + 1720LL))(
           a1: v4[0],
           a2: v2,
           a3: off_35A0,                            // "verifyTicket"
           a4: 1) == 0 )
    {
      return 65542;
    }
    else
    {
      return (unsigned int)-1;
    }
  }
}
```

很难看的代码

通过`off_35A0`，找到`sub_B20`

```c
_BOOL8 __fastcall sub_B20(__int64 a1, __int64 a2, __int64 a3)
{
  int m; // [rsp+10h] [rbp-E0h]
  int k; // [rsp+14h] [rbp-DCh]
  int j; // [rsp+18h] [rbp-D8h]
  int i; // [rsp+1Ch] [rbp-D4h]
  _BYTE v11[16]; // [rsp+80h] [rbp-70h] BYREF
  _BYTE s1[64]; // [rsp+90h] [rbp-60h] BYREF
  _BYTE v13[24]; // [rsp+D0h] [rbp-20h] BYREF
  unsigned __int64 v14; // [rsp+E8h] [rbp-8h]

  v14 = __readfsqword(0x28u);
  if ( a3 != 0 && (*(unsigned int (__fastcall **)(__int64, __int64))(*(_QWORD *)a1 + 1368LL))(a1, a2: a3) == 24 )
  {
    (*(void (__fastcall **)(__int64, __int64, _QWORD, __int64, _BYTE *))(*(_QWORD *)a1 + 1600LL))(
      a1,
      a2: a3,
      a3: 0,
      a4: 24,
      a5: v13);
    for ( i = 0; i < 24; ++i )
      s1[i + 32] = v13[i];
    for ( j = 24; j < 32; ++j )
      s1[j + 32] = 8;
    __memcpy_chk(a1: v11, a2: &qword_600, n16: 16, n16: 16);
    for ( k = 0; k < 2; ++k )
    {
      for ( m = 0; m < 16; ++m )
        s1[16 * k + m] = v11[m] ^ s1[16 * k + 32 + m];
      sub_E00(a1: &s1[16 * k], a2: &s1[16 * k], a3: &qword_610);
      __memcpy_chk(a1: v11, a2: &s1[16 * k], n16: 16, n16: 16);
    }
    return memcmp(s1, s2: &s2_, n: 0x20u) == 0;
  }
  else
  {
    return false;
  }
}
```

`sub_E00`

```c
unsigned __int64 __fastcall sub_E00(__int64 a1, __int64 a2, __int64 a3)
{
  unsigned int v3; // eax
  unsigned int v4; // eax
  int v6; // [rsp+Ch] [rbp-164h]
  int v7; // [rsp+10h] [rbp-160h]
  int v8; // [rsp+14h] [rbp-15Ch]
  int m; // [rsp+18h] [rbp-158h]
  int k; // [rsp+1Ch] [rbp-154h]
  int j; // [rsp+20h] [rbp-150h]
  int i; // [rsp+24h] [rbp-14Ch]
  _DWORD v14[74]; // [rsp+40h] [rbp-130h]
  unsigned __int64 v15; // [rsp+168h] [rbp-8h]

  v15 = __readfsqword(0x28u);
  for ( i = 0; i < 4; ++i )
  {
    v14[i + 36] = *(unsigned __int8 *)(a3 + 4 * i + 3)
                | (*(unsigned __int8 *)(a3 + 4 * i + 2) << 8)
                | (*(unsigned __int8 *)(a3 + 4 * i + 1) << 16)
                | (*(unsigned __int8 *)(a3 + 4 * i) << 24);
    v14[i + 36] ^= dword_640[i];
  }
  for ( j = 0; j < 4; ++j )
    v14[j] = *(unsigned __int8 *)(a1 + 4 * j + 3)
           | (*(unsigned __int8 *)(a1 + 4 * j + 2) << 8)
           | (*(unsigned __int8 *)(a1 + 4 * j + 1) << 16)
           | (*(unsigned __int8 *)(a1 + 4 * j) << 24);
  for ( k = 0; k < 32; ++k )
  {
    v6 = v14[k + 36];
    v3 = sub_1220(a1: dword_650[k] ^ v14[k + 39] ^ (unsigned int)(v14[k + 38] ^ v14[k + 37]));
    v14[k + 40] = sub_11D0(a1: v3) ^ v6;
    v7 = v14[k];
    v4 = sub_1220(a1: v14[k + 40] ^ v14[k + 3] ^ (unsigned int)(v14[k + 2] ^ v14[k + 1]));
    v14[k + 4] = sub_12A0(a1: v4) ^ v7;
  }
  for ( m = 0; m < 4; ++m )
  {
    v8 = v14[35 - m];
    *(_BYTE *)(a2 + 4 * m) = HIBYTE(v8);
    *(_BYTE *)(a2 + 4 * m + 1) = BYTE2(v8);
    *(_BYTE *)(a2 + 4 * m + 2) = BYTE1(v8);
    *(_BYTE *)(a2 + 4 * m + 3) = v8;
  }
  return __readfsqword(0x28u);
}
```

`dword_640`

```
A3B1BAC6,56AA3350,677D9197,B27022DC
```

`dword_650`

```
00070E15,1C232A31,383F464D,545B6269,70777E85,8C939AA1,A8AFB6BD,C4CBD2D9, E0E7EEF5,FC030A11,181F262D,343B4249,50575E65,6C737A81,888F969D,A4ABB2B9, C0C7CED5,DCE3EAF1,F8FF060D,141B2229,30373E45,4C535A61,686F767D,848B9299, A0A7AEB5,BCC3CAD1,D8DFE6ED,F4FB0209,10171E25,2C333A41,484F565D,646B7279
```

`byte_6D0`

```
D6 90 E9 FE CC E1 3D B7  16 B6 14 C2 28 FB 2C 05
2B 67 9A 76 2A BE 04 C3  AA 44 13 26 49 86 06 99
9C 42 50 F4 91 EF 98 7A  33 54 0B 43 ED CF AC 62
E4 B3 1C A9 C9 08 E8 95  80 DF 94 FA 75 8F 3F A6
47 07 A7 FC F3 73 17 BA  83 59 3C 19 E6 85 4F A8
68 6B 81 B2 71 64 DA 8B  F8 EB 0F 4B 70 56 9D 35
1E 24 0E 5E 63 58 D1 A2  25 22 7C 3B 01 21 78 87
D4 00 46 57 9F D3 27 52  4C 36 02 E7 A0 C4 C8 9E
EA BF 8A D2 40 C7 38 B5  A3 F7 F2 CE F9 61 15 A1
E0 AE 5D A4 9B 34 1A 55  AD 93 32 30 F5 8C B1 E3
1D F6 E2 2E 82 66 CA 60  C0 29 23 AB 0D 53 4E 6F
D5 DB 37 45 DE FD 8E 2F  03 FF 6A 72 6D 6C 5B 51
8D 1B AF 92 BB DD BC 7F  11 D9 5C 41 1F 10 5A D8
0A C1 31 88 A5 CD 7B BD  2D 74 D0 12 B8 E5 B4 B0
89 69 97 4A 0C 96 77 7E  65 B9 F1 09 C5 6E C6 84
18 F0 7D EC 3A DC 4D 20  79 EE 5F 3E D7 CB 39 48
```

通过这些特征，加密为SM4加密

```c
    __memcpy_chk(a1: v11, a2: &qword_600, n16: 16, n16: 16);
    for ( k = 0; k < 2; ++k )
    {
      for ( m = 0; m < 16; ++m )
        s1[16 * k + m] = v11[m] ^ s1[16 * k + 32 + m];
      sub_E00(a1: &s1[16 * k], a2: &s1[16 * k], a3: &qword_610);
      __memcpy_chk(a1: v11, a2: &s1[16 * k], n16: 16, n16: 16);
    }
```

从这里可以判断为CBC类型（加密前对明文进行异或）

轮数32，两个移位

```c
__int64 __fastcall sub_11D0(unsigned int a1)
{
  int v2; // [rsp+8h] [rbp-8h]

  v2 = _ROL4___w(a1, a2: 13) ^ a1;
  return (unsigned int)_ROL4___w(a1, a2: 23) ^ v2;
}
```

```c
_int64 __fastcall sub_12A0(int a1)
{
  int v2; // [rsp+10h] [rbp-10h]
  int v3; // [rsp+14h] [rbp-Ch]
  int v4; // [rsp+18h] [rbp-8h]

  v2 = _ROL4___w(a1, a2: 2) ^ a1;
  v3 = _ROL4___w(a1, a2: 10) ^ v2;
  v4 = _ROL4___w(a1, a2: 18) ^ v3;
  return (unsigned int)_ROL4___w(a1, a2: 24) ^ v4;
}
```

`sub_1120`

```c
__int64 __fastcall sub_1220(unsigned int a1)
{
  return byte_6D0[(unsigned __int8)a1]
       | (byte_6D0[BYTE1(a1)] << 8)
       | (byte_6D0[BYTE2(a1)] << 16)
       | (byte_6D0[HIBYTE(a1)] << 24);
}
```

`qword_600`

```
27 A1 0E 8C 54 93 F6 B0 D1 2E 7A 48 65 C0 39 BF
```

密钥`qword_610`

```
51 82 D4 A6 C8 39 E0 7B 12 65 F3 A9 BC 40 DE 78
```

密文

```
CB C1 00 92 2B 6F 1F D7 ED 48 7D 44 57 4F 1B 35 
FF 27 24 06 12 50 9A BC 10 19 20 5F 61 66 84 7A
```

先按标准SM4 CBC类型解密

直接拿标准解密模板，将数据改进去

```python
from struct import unpack, pack
import re

# ==================== 需要改的地方 ====================
CT     = 'CBC100922B6F1FD7ED487D44574F1B35FF27240612509ABC1019205F6166847A'   # 密文 hex
KEY    = '5182D4A6C839E07B1265F3A9BC40DE78'   # 16 字节 key 的 hex 或 ASCII
IV     = '27A10E8C5493F6B0D12E7A4865C039BF'                                   # 16 字节；ECB 留空
MODE   = 'CBC'                                # ECB / CBC
NO_PAD = False                                # True = 保留填充
SELFTEST = False                              # True = 只跑标准测试向量自检
# =====================================================

# 魔改开关（标准 SM4 保持默认即可）
ROUNDS  = 32
SBOX_REPLACE = None   # 题目改了 S 盒时，把 256 字节的表传进来（bytes）
# =====================================================

MASK = 0xFFFFFFFF

SBOX = bytes.fromhex(
    'd690e9fe cce13db7 16b614c2 28fb2c05'
    '2b679a76 2abe04c3 aa441326 49860699'
    '9c4250f4 91ef987a 33540b43 edcfac62'
    'e4b31ca9 c908e895 80df94fa 758f3fa6'
    '4707a7fc f37317ba 83593c19 e6854fa8'
    '686b81b2 7164da8b f8eb0f4b 70569d35'
    '1e240e5e 6358d1a2 25227c3b 01217887'
    'd4004657 9fd32752 4c3602e7 a0c4c89e'
    'eabf8ad2 40c738b5 a3f7f2ce f96115a1'
    'e0ae5da4 9b341a55 ad933230 f58cb1e3'
    '1df6e22e 8266ca60 c02923ab 0d534e6f'
    'd5db3745 defd8e2f 03ff6a72 6d6c5b51'
    '8d1baf92 bbddbc7f 11d95c41 1f105ad8'
    '0ac13188 a5cd7bbd 2d74d012 b8e5b4b0'
    '8969974a 0c96777e 65b9f109 c56ec684'
    '18f07dec 3adc4d20 79ee5f3e d7cb3948'
)

FK = (0xA3B1BAC6, 0x56AA3350, 0x677D9197, 0xB27022DC)
CK = tuple(
    (((4 * i + 0) * 7 & 0xFF) << 24) | (((4 * i + 1) * 7 & 0xFF) << 16) |
    (((4 * i + 2) * 7 & 0xFF) << 8) | ((4 * i + 3) * 7 & 0xFF)
    for i in range(32)
)


def _rotl(x, n):
    return ((x << n) | (x >> (32 - n))) & MASK


def _tau(a, sbox):
    """4 个字节并行过 S 盒"""
    return (sbox[(a >> 24) & 0xFF] << 24) | (sbox[(a >> 16) & 0xFF] << 16) | \
           (sbox[(a >> 8) & 0xFF] << 8) | sbox[a & 0xFF]


def _T(a, sbox):
    """轮函数里的 T = L(tau(x))，L 用 2/10/18/24 移位"""
    b = _tau(a, sbox)
    return (b ^ _rotl(b, 2) ^ _rotl(b, 10) ^ _rotl(b, 18) ^ _rotl(b, 24)) & MASK


def _Tp(a, sbox):
    """密钥扩展里的 T' = L'(tau(x))，L' 用 13/23 移位"""
    b = _tau(a, sbox)
    return (b ^ _rotl(b, 13) ^ _rotl(b, 23)) & MASK


def sm4_round_keys(key, sbox, rounds=ROUNDS):
    mk = list(unpack('>4I', key))
    k = [mk[i] ^ FK[i] for i in range(4)]
    rk = []
    for i in range(rounds):
        k.append((k[i] ^ _Tp(k[i + 1] ^ k[i + 2] ^ k[i + 3] ^ CK[i], sbox)) & MASK)
        rk.append(k[i + 4])
    return rk


def sm4_block(block, rk, sbox):
    x = list(unpack('>4I', block))
    n = len(rk)
    for i in range(n):
        x.append((x[i] ^ _T(x[i + 1] ^ x[i + 2] ^ x[i + 3] ^ rk[i], sbox)) & MASK)
    return pack('>4I', x[n + 3], x[n + 2], x[n + 1], x[n])


def sm4_decrypt(data, key, iv=None, mode='ECB', no_pad=False, sbox=None):
    sbox = sbox or SBOX
    assert len(data) % 16 == 0, '密文长度必须是 16 的倍数'
    rk = sm4_round_keys(key, sbox)[::-1]        # 解密：轮密钥倒序
    out = b''
    prev = iv
    for i in range(0, len(data), 16):
        c = data[i:i + 16]
        pt = sm4_block(c, rk, sbox)  # 先解密
        if mode == 'CBC':
            pt = bytes(a ^ b for a, b in zip(pt, prev))  # 再异或前一块
            prev = c
        out += pt

    if not no_pad and out:
        pad = out[-1]
        if 1 <= pad <= 16 and out.endswith(bytes([pad]) * pad):
            out = out[:-pad]
    return out


def to_bytes(s):
    if isinstance(s, bytes):
        return s
    if len(s) % 2 == 0 and re.fullmatch(r'[0-9a-fA-F]+', s):
        return bytes.fromhex(s)
    return s.encode()


if __name__ == '__main__':
    # 标准测试向量：key = pt = 0123456789abcdeffedcba9876543210
    # 期望密文 681edf34d206965e86b3e94f536e4246
    if SELFTEST or CT.upper() == 'TEST':
        key = bytes.fromhex('0123456789abcdeffedcba9876543210')
        ct  = bytes.fromhex('681edf34d206965e86b3e94f536e4246')
        pt  = sm4_decrypt(ct, key, no_pad=True)
        print('自检明文:', pt.hex())
        print('自检', '通过 ✔' if pt.hex() == key.hex() else '失败 ✘（S 盒或轮函数有问题）')
        raise SystemExit

    ct  = to_bytes(CT)
    key = to_bytes(KEY)
    iv  = to_bytes(IV) if IV else None

    print(f'[i] 密文 {len(ct)} 字节 | key {len(key)} 字节 | mode {MODE}')
    if len(key) != 16:
        print('[!] SM4 的 key 必须是 16 字节')

    tries = [('原样', ct, MODE, iv)]
    if MODE == 'ECB':
        tries.append(('当 CBC 且 iv=0', ct, 'CBC', b'\x00' * 16))
    tries.append(('密文反转', ct[::-1], MODE, iv))

    for name, ct_, mode, ivv in tries:
        if mode == 'CBC' and not ivv:
            continue
        try:
            pt = sm4_decrypt(ct_, key, ivv, mode, NO_PAD, SBOX_REPLACE)
        except Exception as e:
            print(f'[{name}] 失败: {e}')
            continue
        print(f'[{name} / {mode}] {pt!r}')
        if re.search(rb'flag\{|ctf\{', pt, re.I):
            print(f'\n>>> 命中: {pt.decode(errors="replace")}')
```

输出

```
rw0lf_regs_natives!s1lve
```

再写置换

```py
OUT=b'rw0lf_regs_natives!s1lve'
b=bytearray(24)
for i in range(24):
    b[(i+5)%24]=OUT[i]
print("flag{"+b.decode()+"}")
```

输出

```
flag{s1lverw0lf_regs_natives!}
```

***

## 总结

这三道apk题都是org.galactic.aftercare

第一题是纯java层

第二题是native层，JNI静态注册

第三题是native层，JNI动态注册

初步对apk逆向有了一定认识

***

就这样吧

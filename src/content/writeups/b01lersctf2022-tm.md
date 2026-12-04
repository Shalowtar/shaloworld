---
title: 'b01lersCTF2022 · TM'
summary: 'b01lersCTF2022 的 TM：状态机题，先读 sub_1396 建出来的状态表，再顺着 v6 的跳转和函数指针把输入走一遍，密文 ^0x45 后按奇偶回退，还原出 bctf{tur1ng_m4_C_1n3}。'
category: Reverse
subcategories: ['b01lersCTF2022']
event: b01lersCTF2022
tags: ['逆向', 'b01lersCTF2022', '状态机']
tools: ['IDA']
publishedAt: 2026-12-05T00:16:00+08:00
---

一道VM/状态机类的题目，也算是第一次做这类题目

主要是看明白结构，没有其他难点（看明白结构也难啊）

***

#### 侦察

运行程序，试探

![屏幕截图 2026-12-04 190355](/images/b01lersctf2022-tm-01.png)

应该是一个简单的输入校验程序，且有关键字符串

#### IDA分析

通过string关键字符串，找到函数，进而交叉引用找到main等函数

```c
sub_1396();
  ptr = malloc(size: 0x100u);
  ptr_0 = ptr;
  memset(s: ptr, c: 0, n: 0x100u);
  buf_0 = malloc(size: 0x100u);
  buf = buf_0;
  *((_BYTE *)buf + (int)read(fd: 0, buf: buf_0, nbytes: 0x100u)) = 0;
  v6 = *(_QWORD *)s_0;
  v4 = 1;
  while ( v4 != 0 )
  {
    v7 = *((_QWORD *)s_0 + *(int *)(v6 + 4 * (*(char *)ptr_0 + 512LL)));
    v4 = (*(__int64 (**)(void))(v6 + 8LL * *(char *)ptr_0))();
    v6 = v7;
  }
  for ( i = 0; i <= 99; ++i )
    free(ptr: *((void **)s_0 + i));
  free(ptr: ptr);
  free(ptr: buf_0);
  free(ptr: s_0);
  return 0;
```

sub_1396

```c
  s_0 = malloc(size: 0x4B000u);
  memset(s: s_0, c: 0, n: 0x4B000u);
  v56 = malloc(size: 0xC00u);
  for ( i = 0; i <= 255; ++i )
    v56[i] = ::sub_12CC;
  for ( j = 0; j <= 255; ++j )
    *((_DWORD *)v56 + j + 512) = 1;
  *(_QWORD *)s_0 = v56;
  v57 = malloc(size: 0xC00u);
  for ( k = 0; k <= 255; ++k )
    v57[k] = sub_11E9;
  for ( m = 0; m <= 255; ++m )
    *((_DWORD *)v57 + m + 512) = 2;
  *((_QWORD *)s_0 + 1) = v57;
  v58 = malloc(size: 0xC00u);
  for ( n = 0; n <= 255; ++n )
  {
    if ( (n & 1) != 0 )
      sub_12CC = ::sub_12CC;
    else
      sub_12CC = sub_1271;
    v58[n] = sub_12CC;
  }
  for ( ii = 0; ii <= 255; ++ii )
    *((_DWORD *)v58 + ii + 512) = 3;
  *((_DWORD *)v58 + 512) = 4;
  *((_QWORD *)s_0 + 2) = v58;
  v59 = malloc(size: 0xC00u);
  for ( jj = 0; jj <= 255; ++jj )
    v59[jj] = sub_12DB;
  for ( kk = 0; kk <= 255; ++kk )
    *((_DWORD *)v59 + kk + 512) = 1;
  *((_QWORD *)s_0 + 3) = v59;
  v60 = malloc(size: 0xC00u);
  for ( mm = 0; mm <= 255; ++mm )
    v60[mm] = sub_1363;
  for ( nn = 0; nn <= 255; ++nn )
    *((_DWORD *)v60 + nn + 512) = 7;
  *((_QWORD *)s_0 + 4) = v60;
  v61 = malloc(size: 0xC00u);
  for ( i1 = 0; i1 <= 255; ++i1 )
    v61[i1] = reject;
  *((_QWORD *)s_0 + 5) = v61;
  v62 = malloc(size: 0xC00u);
  for ( i2 = 0; i2 <= 255; ++i2 )
    v62[i2] = accept;
  *((_QWORD *)s_0 + 6) = v62;
  v63 = malloc(size: 0xC00u);
  for ( i3 = 0; i3 <= 255; ++i3 )
    v63[i3] = sub_1342;
  for ( i4 = 0; i4 <= 255; ++i4 )
    *((_DWORD *)v63 + i4 + 512) = 5;
  *((_DWORD *)v63 + 568) = 8;
  *((_QWORD *)s_0 + 7) = v63;
  v64 = malloc(size: 0xC00u);
  for ( i5 = 0; i5 <= 255; ++i5 )
    v64[i5] = sub_1342;
  for ( i6 = 0; i6 <= 255; ++i6 )
    *((_DWORD *)v64 + i6 + 512) = 5;
  *((_DWORD *)v64 + 630) = 9;
  *((_QWORD *)s_0 + 8) = v64;
  v65 = malloc(size: 0xC00u);
  for ( i7 = 0; i7 <= 255; ++i7 )
    v65[i7] = sub_1342;
  for ( i8 = 0; i8 <= 255; ++i8 )
    *((_DWORD *)v65 + i8 + 512) = 5;
  *((_DWORD *)v65 + 573) = 10;
  *((_QWORD *)s_0 + 9) = v65;
  v66 = malloc(size: 0xC00u);
  for ( i9 = 0; i9 <= 255; ++i9 )
    v66[i9] = sub_1342;
  for ( i10 = 0; i10 <= 255; ++i10 )
    *((_DWORD *)v66 + i10 + 512) = 5;
  *((_DWORD *)v66 + 628) = 11;
  *((_QWORD *)s_0 + 10) = v66;
  v67 = malloc(size: 0xC00u);
  for ( i11 = 0; i11 <= 255; ++i11 )
    v67[i11] = sub_1342;
  for ( i12 = 0; i12 <= 255; ++i12 )
    *((_DWORD *)v67 + i12 + 512) = 5;
  *((_DWORD *)v67 + 538) = 12;
  *((_QWORD *)s_0 + 11) = v67;
  v68 = malloc(size: 0xC00u);
  for ( i13 = 0; i13 <= 255; ++i13 )
    v68[i13] = sub_1342;
  for ( i14 = 0; i14 <= 255; ++i14 )
    *((_DWORD *)v68 + i14 + 512) = 5;
  *((_DWORD *)v68 + 518) = 13;
  *((_QWORD *)s_0 + 12) = v68;
  v69 = malloc(size: 0xC00u);
  for ( i15 = 0; i15 <= 255; ++i15 )
    v69[i15] = sub_1342;
  for ( i16 = 0; i16 <= 255; ++i16 )
    *((_DWORD *)v69 + i16 + 512) = 5;
  *((_DWORD *)v69 + 538) = 14;
  *((_QWORD *)s_0 + 13) = v69;
  v70 = malloc(size: 0xC00u);
  for ( i17 = 0; i17 <= 255; ++i17 )
    v70[i17] = sub_1342;
  for ( i18 = 0; i18 <= 255; ++i18 )
    *((_DWORD *)v70 + i18 + 512) = 5;
  *((_DWORD *)v70 + 635) = 15;
  *((_QWORD *)s_0 + 14) = v70;
  v71 = malloc(size: 0xC00u);
  for ( i19 = 0; i19 <= 255; ++i19 )
    v71[i19] = sub_1342;
  for ( i20 = 0; i20 <= 255; ++i20 )
    *((_DWORD *)v71 + i20 + 512) = 5;
  *((_DWORD *)v71 + 552) = 16;
  *((_QWORD *)s_0 + 15) = v71;
  v72 = malloc(size: 0xC00u);
  for ( i21 = 0; i21 <= 255; ++i21 )
    v72[i21] = sub_1342;
  for ( i22 = 0; i22 <= 255; ++i22 )
    *((_DWORD *)v72 + i22 + 512) = 5;
  *((_DWORD *)v72 + 538) = 17;
  *((_QWORD *)s_0 + 16) = v72;
  v73 = malloc(size: 0xC00u);
  for ( i23 = 0; i23 <= 255; ++i23 )
    v73[i23] = sub_1342;
  for ( i24 = 0; i24 <= 255; ++i24 )
    *((_DWORD *)v73 + i24 + 512) = 5;
  *((_DWORD *)v73 + 546) = 18;
  *((_QWORD *)s_0 + 17) = v73;
  v74 = malloc(size: 0xC00u);
  for ( i25 = 0; i25 <= 255; ++i25 )
    v74[i25] = sub_1342;
  for ( i26 = 0; i26 <= 255; ++i26 )
    *((_DWORD *)v74 + i26 + 512) = 5;
  *((_DWORD *)v74 + 573) = 19;
  *((_QWORD *)s_0 + 18) = v74;
  v75 = malloc(size: 0xC00u);
  for ( i27 = 0; i27 <= 255; ++i27 )
    v75[i27] = sub_1342;
  for ( i28 = 0; i28 <= 255; ++i28 )
    *((_DWORD *)v75 + i28 + 512) = 5;
  *((_DWORD *)v75 + 628) = 20;
  *((_QWORD *)s_0 + 19) = v75;
  v76 = malloc(size: 0xC00u);
  for ( i29 = 0; i29 <= 255; ++i29 )
    v76[i29] = sub_1342;
  for ( i30 = 0; i30 <= 255; ++i30 )
    *((_DWORD *)v76 + i30 + 512) = 5;
  *((_DWORD *)v76 + 569) = 21;
  *((_QWORD *)s_0 + 20) = v76;
  v77 = malloc(size: 0xC00u);
  for ( i31 = 0; i31 <= 255; ++i31 )
    v77[i31] = sub_1342;
  for ( i32 = 0; i32 <= 255; ++i32 )
    *((_DWORD *)v77 + i32 + 512) = 5;
  *((_DWORD *)v77 + 560) = 22;
  *((_QWORD *)s_0 + 21) = v77;
  v78 = malloc(size: 0xC00u);
  for ( i33 = 0; i33 <= 255; ++i33 )
    v78[i33] = sub_1342;
  for ( i34 = 0; i34 <= 255; ++i34 )
    *((_DWORD *)v78 + i34 + 512) = 5;
  *((_DWORD *)v78 + 571) = 23;
  *((_QWORD *)s_0 + 22) = v78;
  v79 = malloc(size: 0xC00u);
  for ( i35 = 0; i35 <= 255; ++i35 )
    v79[i35] = sub_1342;
  for ( i36 = 0; i36 <= 255; ++i36 )
    *((_DWORD *)v79 + i36 + 512) = 5;
  *((_DWORD *)v79 + 574) = 24;
  *((_QWORD *)s_0 + 23) = v79;
  v80 = malloc(size: 0xC00u);
  for ( i37 = 0; i37 <= 255; ++i37 )
    v80[i37] = sub_1342;
  for ( i38 = 0; i38 <= 255; ++i38 )
    *((_DWORD *)v80 + i38 + 512) = 5;
  *((_DWORD *)v80 + 565) = 25;
  *((_QWORD *)s_0 + 24) = v80;
  v81 = malloc(size: 0xC00u);
  for ( i39 = 0; i39 <= 255; ++i39 )
    v81[i39] = sub_1342;
  for ( i40 = 0; i40 <= 255; ++i40 )
    *((_DWORD *)v81 + i40 + 512) = 5;
  *((_DWORD *)v81 + 571) = 26;
  *((_QWORD *)s_0 + 25) = v81;
  v82 = malloc(size: 0xC00u);
  for ( i41 = 0; i41 <= 255; ++i41 )
    v82[i41] = sub_1342;
  for ( i42 = 0; i42 <= 255; ++i42 )
    *((_DWORD *)v82 + i42 + 512) = 5;
  *((_DWORD *)v82 + 550) = 27;
  *((_QWORD *)s_0 + 26) = v82;
  v83 = malloc(size: 0xC00u);
  for ( i43 = 0; i43 <= 255; ++i43 )
    v83[i43] = sub_1342;
  for ( i44 = 0; i44 <= 255; ++i44 )
    *((_DWORD *)v83 + i44 + 512) = 5;
  *((_DWORD *)v83 + 553) = 6;
  *((_QWORD *)s_0 + 27) = v83;
  return v83;
```

分析main

首先调用sub_1396，构建状态表；

然后分别在内存上，为ptr,buf_0开辟空间并初始化0；

读取输入，将输入存到buf，并补0；

然后给v6，v4附上初始状态；

进入循环，每轮循环，通过ptr_0[0]来确定v7，进而翻新v6，通过v4调用的函数返回值来控制循环的继续和终止

现在需要弄清楚v6的更新，v4调用的是什么函数

首先理出函数

```c
__int64 sub_12CC()
{
  return 1;
}
```

```c
__int64 sub_11E9()
{
  *(_BYTE *)ptr_0 = *(_BYTE *)buf;
  buf = (char *)buf + 1;
  return 1;
}
```

```c
__int64 sub_1271()
{
  *(_BYTE *)ptr_0 += 10;
  return 1;
}
```

```c
__int64 sub_12DB()
{
  *(_BYTE *)ptr_0 ^= 0x45u;
  ptr_0 = (char *)ptr_0 + 1;
  return 1;
}
```

```c
__int64 sub_1363()
{
  ptr_0 = (char *)ptr_0 - 1;
  ptr_0 = (char *)ptr_0 - 1;
  return 1;
}
```

```c
__int64 sub_1296()
{
  puts(s: "Input rejected.");
  return 0;
}
```

```c
__int64 accept()
{
  puts(s: "Input accepted.");
  return 0;
}
```

```c
__int64 sub_1342()
{
  ptr_0 = (char *)ptr_0 - 1;
  return 1;
}
```

可以看到，除了sub_1296,accept这两个函数返回0，能够让循环终止，其他函数均返回1，循环会继续；其中，sub_11E9读入了输入，并进到下一个字节；sub_12DB，sub_1271有运算操作；sub_1363，sub_1342均是回退；在后面，那些sub_1342的位置，能找到一些单独赋值的数据，可以以进到下一个s_0[]，除了那个数据，其他均是5，而得到s_0[5]，则会抵达失败路径

也就是，对每一个字节进行处理后，经过检验，最后需要到达s_0[6]才能成功

再看算法

```c
for ( n = 0; n <= 255; ++n )
  {
    if ( (n & 1) != 0 )
      sub_12CC = ::sub_12CC;
    else
      sub_12CC = sub_1271;
    v58[n] = sub_12CC;
  }
  for ( ii = 0; ii <= 255; ++ii )
    *((_DWORD *)v58 + ii + 512) = 3;
  *((_DWORD *)v58 + 512) = 4;
  *((_QWORD *)s_0 + 2) = v58;
```

这里将奇偶分到了两个走向，如果是奇数，走sub_12CC，返回1；如果是偶数，走sub_1271，给数据+10，再返回1

```c
v59 = malloc(size: 0xC00u);
  for ( jj = 0; jj <= 255; ++jj )
    v59[jj] = sub_12DB;
  for ( kk = 0; kk <= 255; ++kk )
    *((_DWORD *)v59 + kk + 512) = 1;
  *((_QWORD *)s_0 + 3) = v59;
```

这里sub_12DB的作用是tmp^0x45u

```
 v60 = malloc(size: 0xC00u);
  for ( mm = 0; mm <= 255; ++mm )
    v60[mm] = sub_1363;
  for ( nn = 0; nn <= 255; ++nn )
    *((_DWORD *)v60 + nn + 512) = 7;
  *((_QWORD *)s_0 + 4) = v60;
```

这里，sub_1363直接回退两个字节，然后再跳转到s_0[7]进入校验

所以，经过加密算法后的输入，应该要让v7指向那个唯一不同的值

```
v7 = *((_QWORD *)s_0 + *(int *)(v6 + 4 * (*(char *)tmp + 512LL)))
```

那么，tmp+512应该要对应到特殊值的位置

找出每个特殊值，即密文

```
568,630,573,628,538,518,538,635,552,538,546,573,628,569,560,571,574,565,571,550,553
```

算回

```
56, 118, 61, 116, 26, 6, 26, 123, 40, 26, 34, 61, 116, 57, 48, 59, 62, 53, 59, 38, 41
```

前面已得，tmp^=0x45u，奇数tmp=s，偶数tmp=s+10;那么，逆过来就是，k^=0x45u，然后偶数s=k-10，奇数s=k

#### 解密

```c
#include <stdio.h>

int main() {
    int k[21] = {56,118,61,116,26,6,26,123,40,26,34,61,116,57,48,59,62,53,59,38,41};

    for (int i = 20; i >= 0; i--) 
    {
        int s = k[i] ^ 0x45;
        putchar((s & 1) ? s : s - 10);
    }
    putchar('\n');
    return 0;
}
```

输出

```
bctf{tur1ng_m4_C_1n3}
```

***

#### 总结

第一次做这种vm/状态机类的题，分析起来好为难，特别是理解通过输入来进入各个状态，再到各个状态里面进行处理。此题算法非常简单，逻辑也很好理出，但是

做此题卡了很久，原因有以下几点

1.没有注意到形如vn[x]=sub_xxxx存的是地址，v4=xxx()是在调用函数，所以在main里面分析时就卡住了

2.没有注意到特殊写入的值

3.没有注意到类型的强转，导致在下标上面整很久

***

就这样吧


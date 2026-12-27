---
title: 'SparkCTF week5 · 匿名'
summary: '一道 lambda 演算的逆向：church/apply/unchurch 交叉递归理不动，最后只看读写行为把它当黑盒，采样建表反推出 f(x)=2x+3。'
category: Reverse
subcategories: ['SparkCTF2026', 'week5']
event: SparkCTF2026
tags: ['逆向', 'lambda']
tools: ['IDA']
publishedAt: 2026-12-26T16:25:00+08:00
---

一道lambda的逆向题

***

## 分析

首先分析文件（略），进入ida后，根据得到的字符串信息，定位业务函数

```c
 v32 = __readfsqword(0x28u);
  n113 = 113;
  n0x40 = u16(a1: &word_402024, argv, envp);
  v18 = u16(a1: &word_402026, argv: argv_1, envp: envp_1);
  if ( n0x40 == 0 || n0x40 > 0x40 || n113 != 2 * n0x40 + v18 + 8 )
    fail();
  n0x7F = 0;
  v12 = 0;
  fwrite(ptr: "flag> ", size: 1u, n: 6u, s: stdout);
  fflush(stream: stdout);
  while ( 1 )
  {
    n10 = getchar();
    if ( n10 == -1 || n10 == 10 )
      break;
    if ( n0x7F > 0x7F )
    {
      v12 = 1;
    }
    else
    {
      v5 = n0x7F++;
      s1[v5] = n10;
    }
  }
  if ( n0x7F != 0 && s1[n0x7F - 1] == 13 )
    --n0x7F;
  v6 = v12 == 0 && n0x7F == n0x40 + 6LL;
  v13 = v6;
  if ( v6 )
  {
    v7 = memcmp(s1, s2: "flag{", n: 5u) == 0 && s1[n0x7F - 1] == 125;
    v13 = v7;
  }
  if ( v13 )
  {
    for ( i = 0; i < n0x40; ++i )
    {
      if ( s1[i + 5] <= 0x1Fu || s1[i + 5] > 0x7Eu )
        v13 = false;
    }
  }
  if ( v13 )
  {
    p_argva = 0;
    v28 = (__int64)&byte_402028;
    v29 = v18;
    v30 = 0;
    v25 = parse(a1: &v28, a2: 0, &p_argva);
    if ( v30 != v29 )
      fail();
    v26 = evaluate(a1: v25, a2: nullptr, &p_argva);
    v15 = 0;
    for ( j = 0; j < n0x40; ++j )
    {
      argva = nullptr;
      v9 = (_DWORD *)church(i: (unsigned __int8)s1[j + 5], p_argva: &argva);
      v27 = apply(a1: v26, a2: v9, p_argva: &argva);
      i_4 = unchurch(a1: (__int64)v27, p_argva: &argva);
      v15 |= i_4 != (unsigned int)u16(
                                    a1: (unsigned __int16 *)(2 * j + (unsigned __int64)v18 + 0x402028),
                                    argv: argv_2,
                                    envp: (const char **)(2 * j));
      release(p_argva: &argva);
    }
    release((char **)&p_argva);
    if ( v15 != 0 )
      Wrong = "Wrong";
    else
      Wrong = "Correct";
    puts(s: Wrong);
    return v15 != 0;
  }
  else
  {
    puts(s: "Wrong");
    return 1;
  }
```

输入格式校验（略）

从correct和wrong入手，逆推条件要求

可以看到，判断正确的分支依据是`v15==0`，然后看v15的来源

```c
     v15 |= i_4 != (unsigned int)u16(
                                    a1: (unsigned __int16 *)(2 * j + (unsigned __int64)v18 + 0x402028),
                                    argv: argv_2,
                                    envp: (const char **)(2 * j));
```

而函数`u16`

```c
 return *a1;
```

因此，比较的密文就是`2 * j + v18 + 0x402028`地址对应的数据了

先把数据拿出来

```
8B 00 E1 00 C1 00 ED 00 C1 00 DB 00 63 00 EF 00 
CD 00 C1 00 DB 00 C5 00 DD 00 C7 00 CB 00 C5 00
CB 00 C5 00 CB 00 C5 00 81 00 81 00 81 00
```

接着，可以看到，原式是`v15 = v15 | (i_4 != c)`,循环23次，也就是23字节逐字节比较

即`s[j] == c[j]`

接下来则看，i_4是怎么来的

```c
argva = nullptr;
v9 = (_DWORD *)church(i: (unsigned __int8)s1[j + 5], p_argva: &argva);
v27 = apply(a1: v26, a2: v9, p_argva: &argva);
i_4 = unchurch(a1: (__int64)v27, p_argva: &argva);
```

可以看到，从输入的正文内容开始，依次是s1-v9-v27-i_4

经过了`church`-`apply`-`unchurch`，其中，还用到了`v26`,`&argva`

再看`v26`的由来

```c
p_argva = 0;
v28 = (__int64)&byte_402028;
v29 = v18;
v30 = 0;
v25 = parse(a1: &v28, a2: 0, &p_argva);
v26 = evaluate(a1: v25, a2: nullptr, &p_argva);
```

可以看到，通过`evaluate`函数以`v25`作为第一参，得到`v26`的值

下面是这几个函数的伪代码

`parse`

```c
__int64 __fastcall parse(__int64 *a1, unsigned int a2, __int64 *p_argva)
{
  __int64 v4; // rax
  int n2; // [rsp+28h] [rbp-18h]
  unsigned int v9; // [rsp+2Ch] [rbp-14h]
  __int64 v10; // [rsp+30h] [rbp-10h]
  __int64 v11; // [rsp+38h] [rbp-8h]

  n2 = byte(a1);
  if ( n2 != 0 )
  {
    if ( n2 == 1 )
    {
      v4 = parse(a1, a2: a2 + 1, p_argva);
      return node(a1: (__int64)p_argva, a2: 1, a3: 0, a4: v4, a5: 0);
    }
    else
    {
      if ( n2 != 2 )
        fail();
      v10 = parse(a1, a2, p_argva);
      v11 = parse(a1, a2, p_argva);
      return node(a1: (__int64)p_argva, a2: 2, a3: 0, a4: v10, a5: v11);
    }
  }
  else
  {
    v9 = byte(a1);
    if ( v9 >= a2 )
      fail();
    return node(a1: (__int64)p_argva, a2: 0, a3: v9, a4: 0, a5: 0);
  }
}
```

该函数通过`n2`的值来选择不同的路，并进行迭代，返回一个地址给`v25`。

`byte`

```c
__int64 __fastcall byte(__int64 *a1)
{
  __int64 v1; // rsi
  __int64 v2; // rax

  if ( a1[2] >= (unsigned __int64)a1[1] )
    fail();
  v1 = *a1;
  v2 = a1[2];
  a1[2] = v2 + 1;
  return *(unsigned __int8 *)(v1 + v2);
}
```

这个函数起到了一字节前进的作用，如果`a1[2]<a1[1]`，则每次给`a1[2]+1`，并且，返回`a1[0][v2]`(我理解的语义是这样，因为a1[0]指向的是一个数组的首地址，询问ai后，ai肯定了语义正确，只是不能这样来编译），然后终止条件是`a1[2]>=a1[1]`，而`a1[1]=0x3B`，即59，则最大边界为59

`node`

```c
_QWORD *__fastcall node(_QWORD *a1, int a2, int a3, __int64 a4, __int64 a5)
{
  _QWORD *result; // rax

  result = allocate(a1, a2: 24);
  *(_DWORD *)result = a2;
  *((_DWORD *)result + 1) = a3;
  result[1] = a4;
  result[2] = a5;
  return result;
}
```

将传入的数据打包，result声明是8字节指针，申请了24字节的空间，指向这24字节空间的首地址，强转4字节存放前两个数据，再存后两个数据，然后打包成新的result指针返回去

`evaluate`

```c
_QWORD *__fastcall evaluate(__int64 a1, _QWORD *a2, __int64 *p_argva)
{
  _QWORD *result; // rax
  _QWORD *v5; // [rsp+10h] [rbp-30h]
  unsigned int i; // [rsp+24h] [rbp-1Ch]
  __int64 v8; // [rsp+28h] [rbp-18h]
  _DWORD *v9; // [rsp+30h] [rbp-10h]

  v5 = a2;
  if ( *(_DWORD *)a1 != 0 )
  {
    if ( *(_DWORD *)a1 == 1 )
    {
      result = allocate(a1: p_argva, a2: 24);
      *(_DWORD *)result = 0;
      result[1] = *(_QWORD *)(a1 + 8);
      result[2] = v5;
    }
    else
    {
      if ( *(_DWORD *)a1 != 2 )
        fail();
      v8 = evaluate(a1: *(_QWORD *)(a1 + 8), a2, p_argva);
      v9 = (_DWORD *)evaluate(a1: *(_QWORD *)(a1 + 16), a2: v5, p_argva);
      return apply(a1: v8, a2: v9, (char **)p_argva);
    }
  }
  else
  {
    for ( i = 0; i < *(_DWORD *)(a1 + 4); ++i )
    {
      if ( v5 == nullptr )
        fail();
      v5 = (_QWORD *)v5[1];
    }
    if ( v5 == nullptr )
      fail();
    return (_QWORD *)*v5;
  }
  return result;
}
```

不想看，根据`v25`指向的值来选择路线，得到`v26`的值

`allocate`

```c
_QWORD *__fastcall allocate(_QWORD *a1, __int64 a2)
{
  _QWORD *v4; // [rsp+18h] [rbp-8h]

  v4 = calloc(nmemb: 1u, size: a2 + 48);
  if ( v4 == nullptr )
    fail();
  *v4 = *a1;
  *a1 = v4;
  return v4 + 6;
}
```

这个函数则是申请了一块内存，并将新块`v4`指向了旧块`a1`，再将旧块`a1`指向新块对应的地址`v4`，然后+6偏移，但是，v4的声明是qw，即步长为8，则偏移为48，而输入进的a2=24，算上48的偏移，虽然实际开的空间是72字节，但新块指向的空间是24字节

`apply`

```c
_DWORD *__fastcall apply(__int64 a1, _DWORD *a2, char **p_argva)
{
  _DWORD *result; // rax
  _QWORD *v7; // [rsp+28h] [rbp-8h]

  if ( *(_DWORD *)a1 != 0 )
  {
    if ( *(_DWORD *)a1 != 1 || *a2 != 2 )
      fail();
    result = allocate(a1: p_argva, a2: 24);
    *result = 2;
    result[1] = a2[1] + 1;
  }
  else
  {
    v7 = allocate(a1: p_argva, a2: 16);
    *v7 = a2;
    v7[1] = *(_QWORD *)(a1 + 16);
    return (_DWORD *)evaluate(a1: *(_QWORD *)(a1 + 8), a2: v7, (__int64 *)p_argva);
  }
  return result;
}
```

两条分支，一个给值+1，另一个则调用

`church`

```c
__int64 __fastcall church(unsigned int i, char **p_argva)
{
  __int64 v2; // rax
  unsigned int j; // [rsp+14h] [rbp-1Ch]
  __int64 v7; // [rsp+18h] [rbp-18h]
  __int64 v8; // [rsp+20h] [rbp-10h]
  __int64 v9; // [rsp+28h] [rbp-8h]

  v7 = node(a1: (__int64)p_argva, a2: 0, a3: 0, a4: 0, a5: 0);
  v8 = node(a1: (__int64)p_argva, a2: 0, a3: 1, a4: 0, a5: 0);
  for ( j = 0; j < i; ++j )
    v7 = node(a1: (__int64)p_argva, a2: 2, a3: 0, a4: v8, a5: v7);
  v9 = node(a1: (__int64)p_argva, a2: 1, a3: 0, a4: v7, a5: 0);
  v2 = node(a1: (__int64)p_argva, a2: 1, a3: 0, a4: v9, a5: 0);
  return evaluate(a1: v2, a2: nullptr, (__int64 *)p_argva);
}
```

先用`a3=0，1`两个参数，通过`node`，分别构建`v7`，`v8`，再以读入的输入的一个字节为循环次数，以`v8`和旧的`v7`为参数，得到新的`v7`，再到`v9`、`v2`，然后以`v2`为参数，经过`evaluate`得到返回值

前面就是在套分支，一层包一层

`unchurch`

```c
__int64 __fastcall unchurch(__int64 a1, char **p_argva)
{
  _DWORD *v5; // [rsp+10h] [rbp-20h]
  _DWORD *v6; // [rsp+18h] [rbp-18h]
  _DWORD *v7; // [rsp+20h] [rbp-10h]
  _DWORD *v8; // [rsp+28h] [rbp-8h]

  v5 = allocate(a1: p_argva, a2: 24);
  v6 = allocate(a1: p_argva, a2: 24);
  *v5 = 1;
  *v6 = 2;
  v7 = apply(a1, a2: v5, p_argva);
  v8 = apply(a1: (__int64)v7, a2: v6, p_argva);
  if ( *v8 != 2 || v8[1] > 0xFFFFu )
    fail();
  return (unsigned int)v8[1];
}
```

这里得回一个值

***

要将所有的函数和分支都理清楚，不太现实，里面涉及到递归，交叉调用等

而我在想，v25，v26的生成不依赖输入，而从处理输入到输出的部分，都是读值，没有写值

那我是不是可以将这些复杂的调用，处理，看作一个整体，也就是`output=function(input)`

 由于输入决定的是套娃层数，而这些函数又只是读这些套好的娃，没有写操作

那么，同一个输入经过处理后，应该会准确对应到同一个一个输出值，那么就能将输入-输出的对应表建起来

于是，就可以试试，是不是如此

所以输入全是A，全是B尝试一下

首先是输入全是A

下断点在判断之前，运行后，查看返回值

第一次：A=>133

第二次：A=>133

第一次：B=>135

第二次：B=>135

那么应该能确定，一次输入，对应的输出是确定的

重新运行程序，得到的结果也是一样的，可以确认这种对应

而`ord('A')=65`,`ord('B')=66`,可以推出这里的映射关系是`f(x)=2x+3`

拿前面的数据

```
8B 00 E1 00 C1 00 ED 00 C1 00 DB 00 63 00 EF 00 
CD 00 C1 00 DB 00 C5 00 DD 00 C7 00 CB 00 C5 00
CB 00 C5 00 CB 00 C5 00 81 00 81 00 81 00
```

逆回去就是`x=(y-3)/2`

### 解密

```py
d=bytes.fromhex("
8B00E100C100ED00
C100DB006300EF00
CD00C100DB00C500
DD00C700CB00C500
CB00C500CB00C500
810081008100")
s=""
for i in range(0, len(d), 2):
    t = int.from_bytes(d[i:i+2], "little")
    c=(t-3)//2
    s+=chr(c)
print("flag{"+s+"}")
```

输出

```
flag{Do_u_l0ve_lambdadada???}
```

***

## 总结

分析起来很为难，构建不出来那种分支

感觉遇到这种很复杂的关系时，就无从下手了

即便我已经去理这些函数的行为了，但是还是感觉不太明白

但是这些函数不用一一逆向，因为他们可以构成一个整体

单独来看，无从下手了

注意到只有读操作，指针移动操作，没有写操作

所以这几个函数可以整体当作一个黑盒

然后把输入和输出的对应表建起来就可以了

解密就直接查表

***

就这样吧

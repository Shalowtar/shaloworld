---
title: 'TAMUCTF 2023 · Nothing'
summary: '两道 push-ret 伪调用花指令：IDA 栈分析在 retn 处断掉，手动 NOP 掉跳转再重建函数，一题是三段字符串异或，一题是单表代换。'
category: Reverse
subcategories: ['其他']
event: TAMUCTF 2023
tags: ['逆向', '花指令', 'TAMUCTF2023']
tools: ['IDA']
publishedAt: 2026-12-08T19:20:00+08:00
---

两道花指令的题

***

## Nothing1

### 分析

运行程序，输出”not here“ ”also not here“，emm

在ida里面继续，跟进这个字符串，找到main

```asm
000 push    rbp
008 mov     rbp, rsp
008 sub     rsp, 60h
068 mov     [rbp+var_54], edi
068 mov     [rbp+var_60], rsi
068 lea     rdi, aNotHere   ; "not here"
068 call    _puts
068 lea     rax, cs:0FFFFFFFFFFC011ABh
068 mov     rdi, rax
068 call    sub_1155
068 mov     [rbp+var_10], rax
068 push    [rbp+var_10]
070 retn
    main endp ; sp-analysis failed
```

可以看到，分析断了，问题应该出在这里

```
068 push    [rbp+var_10]
070 retn
```

这里应该是想通过push ret的方式进行跳转，但是ida不能识别出来，看地址的来源

```
068 lea     rax, cs:0FFFFFFFFFFC011ABh
068 mov     rdi, rax
068 call    sub_1155
068 mov     [rbp+var_10], rax
```

我不会算，让AI计算了一下，这里push的地址就是0x11AB，可以直接把这两个nop掉，然后重建函数

```c
void __fastcall main(int n2, char **a2, char **a3)
{
  char s[5]; // [rsp+1Bh] [rbp-45h] BYREF
  char s2[16]; // [rsp+20h] [rbp-40h] BYREF
  __int64 v7; // [rsp+30h] [rbp-30h]
  char hku_n_sb[24]; // [rsp+38h] [rbp-28h] BYREF
  __int64 v9; // [rsp+50h] [rbp-10h]
  size_t i; // [rsp+58h] [rbp-8h]

  puts(s: "not here");
  v9 = sub_1155(a1: -4189781);
  if ( n2 == 2 )
  {
    qmemcpy(s2, "ghefi~nbqVsdyRh`", sizeof(s2));
    v7 = 0x48737D604C767F65LL;
    strcpy(hku_n_sb, "hku|n|sb");
    strcpy(s, "good");
    for ( i = 0; i < strlen(s: a2[1]); ++i )
      a2[1][i] ^= i;
    if ( strcmp(s1: a2[1], s2) == 0 )
      puts(s);
  }
}
```

就是把三段拿来异或，计算得flag

```
gigem{hey_you_found_the_program}
```

***

## Nothing2

### 分析

运行程序，输出了一个”this is main“，意义不明

先进ida里面进行分析，在字符串里面找到这个”this is main“，跟到main函数

```c
int __fastcall main(int a1, char **a2, char **a3)
{
  return puts(s: "this is main");
}
```

额，看来只是个幌子

```c
void sub_1169()
{
  __int64 v0; // kr00_8

  v0 = sub_1155(a1: -4189809);
  __asm { retn }
}
```

继续寻找，在main的汇编上方，找到了关键点”correct“，但是没有被建成函数，应该就是被花了

```asm
.text:0000000000001169 000 55                            push    rbp
.text:000000000000116A 008 48 89 E5                      mov     rbp, rsp
.text:000000000000116D 008 48 83 EC 70                   sub     rsp, 70h
.text:0000000000001171 078 89 7D 9C                      mov     [rbp+var_64], edi
.text:0000000000001174 078 48 89 75 90                   mov     [rbp+var_70], rsi
.text:0000000000001178 078 48 8D 05 10 00 C0 FF          lea     rax, cs:0FFFFFFFFFFC0118Fh
.text:000000000000117F 078 48 89 C7                      mov     rdi, rax
.text:0000000000001182 078 E8 CE FF FF FF                call    sub_1155
.text:0000000000001182
.text:0000000000001187 078 48 89 45 F0                   mov     [rbp+var_10], rax
.text:000000000000118B 078 FF 75 F0                      push    [rbp+var_10]
.text:000000000000118E 080 C3                            retn
.text:000000000000118E
.text:000000000000118E                                   sub_1169 endp ; sp-analysis failed
```

看到末尾这里

```
 push    qword ptr [rbp-10h]
retn
```

和前面一样的操作，去花

```c
void __fastcall sub_1169(int n2, __int64 a2)
{
  char correct_flag_[54]; // [rsp+12h] [rbp-5Eh] BYREF
  unsigned __int64 n0x27; // [rsp+48h] [rbp-28h]
  size_t i_1; // [rsp+50h] [rbp-20h]
  size_t i_2; // [rsp+58h] [rbp-18h]
  __int64 v8; // [rsp+60h] [rbp-10h]
  size_t i; // [rsp+68h] [rbp-8h]

  v8 = sub_1155(a1: -4189809);
  if ( n2 == 2 )
  {
    qmemcpy(&correct_flag_[14], "oao9{5in17smtisnm6bmt1bprznmrb{ye12", 35);
    i_2 = strlen(s: &correct_flag_[14]);
    i_1 = strlen(s: *(const char **)(a2 + 8));
    if ( i_2 == i_1 )
    {
      for ( i = 0; i < i_1; ++i )
      {
        n0x27 = strchr(s: "abcdefghijklmnopqrstuvwxyz1234567890{}_", c: *(char *)(*(_QWORD *)(a2 + 8) + i))
              - "abcdefghijklmnopqrstuvwxyz1234567890{}_";
        if ( n0x27 >= 0x27 || a4piq9zovafg81h[n0x27] != correct_flag_[i + 14] )
          return;
      }
      strcpy(correct_flag_, "correct flag!");
      puts(s: correct_flag_);
    }
  }
}
```

现在就正常了，看调用

```c
void __fastcall init(unsigned int a1, __int64 a2, __int64 a3)
{
  signed __int64 i_1; // rbp
  __int64 i; // rbx

  init_proc();
  i_1 = &off_3DF0 - funcs_1391;
  if ( i_1 != 0 )
  {
    for ( i = 0; i != i_1; ++i )
      ((void (__fastcall *)(_QWORD, __int64, __int64))funcs_1391[i])(a1, a2, a3);
  }
}
```

在这个汇编里面

```
call    ds:(funcs_1391 - 3DE0h)[r12+rbx*8]
```

这个call实际上就是call sub_1169

所以这里的` ((void (__fastcall *)(_QWORD, __int64, __int64))funcs_1391[i])`就是sub_1169

然后这个过程就是简单的单表代换，密文`4piq9zovafg8{1hkcm7std03xle}ry6w_ujn52b`

***

### 解密

```c
#include <stdio.h>
#include <string.h>

int main(void)
{
    const char *alpha = "abcdefghijklmnopqrstuvwxyz1234567890{}_";
    const char *table = "4piq9zovafg8{1hkcm7std03xle}ry6w_ujn52b";
    const char *enc   = "oao9{5in17smtisnm6bmt1bprznmrb{ye12";

    for (size_t i = 0; enc[i]; i++)
        putchar(alpha[strchr(table, enc[i]) - table]);
    putchar('\n');
    return 0;
}
```

输出

```
gigem{c0nstruct0r5_run_b3f0r3_m41n}
```

***

## 总结

过程比较简单，花指令类型都是push-ret伪调用，间接跳转

而且这个跳转跟没有一样

***

就这样吧

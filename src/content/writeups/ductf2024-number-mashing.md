---
title: 'DUCTF2024 · number-mashing'
summary: 'DUCTF2024 的入门题，考 C 语言的有符号与无符号边界：让 v4 / v5[0] == v4 成立，输入 -2147483648 -1，靠 INT_MIN / -1 的溢出回到 INT_MIN 拿到 flag。'
category: Reverse
subcategories: ['DUCTF2024']
event: DUCTF2024
tags: ['逆向', 'DUCTF2024', '整数溢出']
tools: ['IDA']
publishedAt: 2026-11-30T12:40:00+08:00
---

这是一道入门题，我觉得更多是在考 C 语言基础——符号问题。

## 伪代码

```c
int __fastcall main(int argc, const char **argv, const char **envp)
{
  int v4; // [xsp+14h] [xbp+14h] BYREF
  _DWORD v5[2]; // [xsp+18h] [xbp+18h] BYREF
  FILE *stream; // [xsp+20h] [xbp+20h]
  _QWORD ptr[32]; // [xsp+28h] [xbp+28h] BYREF

  setvbuf(stream: stdout, buf: nullptr, modes: 2, n: 0);
  setvbuf(stream: stdin, buf: nullptr, modes: 2, n: 0);
  printf(format: "Give me some numbers: ");
  __isoc99_scanf(a1: "%d %d", &v4, v5);
  if ( v4 == 0 || v5[0] <= 1u )
  {
    puts(s: "Nope!");
    exit(status: 1);
  }
  v5[1] = v4 / v5[0];
  if ( v4 / v5[0] != v4 )
  {
    puts(s: "Nope!");
    exit(status: 1);
  }
  memset(ptr, 0, sizeof(ptr));
  stream = fopen(filename: "flag.txt", modes: "r");
  fread(ptr, size: 1u, n: 0x100u, stream);
  printf(format: "Correct! %s\n", (const char *)ptr);
  return 0;
}
```

可以很好找出正确路径要求。

## 约束条件

输入两个数，提取出来的约束条件是：

```c
v4 != 0 && v5[0] > 1u
v4 / v5[0] == v4
```

声明都是默认有符号，记 `v4 = x`，`v5[0] = y`。

可以看到：

```c
x / y == x
```

正常理解有两种情况：

1. `x = 0`
2. `x != 0`，`y = 1`

但约束要求 `x != 0`，且 `y > 1u`，这两条路都被堵住了。

## 只剩 y = -1

`y` 是和 `1u` 做无符号比较。`-1` 的机器表示是 `0xFFFFFFFF`，按无符号看是 `4294967295`，所以 `y = -1` 能满足 `y > 1u`。

然后看 `x`。在有符号时取最小值 `INT_MIN`，也就是 `-2147483648`，除以 `-1` 后，会变成 `2147483648`，即 `INT_MAX + 1`。

但是，有符号溢出 1 位，会回到 `INT_MIN`，于是 `x / y == x` 成立。

这里，`|INT_MIN| - |INT_MAX| = 1`，因为 0 占了一个位置。

于是输入：

```text
-2147483648 -1
```

得到正确结果。

## 综上

这道题考在 C 语言的符号上。

严格说，`INT_MIN / -1` 在 C 里是未定义行为，这里是特定编译和运行环境下溢回 `INT_MIN`；实际做题时还是要以程序的真实行为为准。

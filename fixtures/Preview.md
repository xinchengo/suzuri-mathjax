# Suzuri · Fira Math

Move the cursor into the first block, change KL to D, then leave it.

$$
\newcommand{\KL}[2]{\operatorname{D}({#1}\parallel{#2})}
\KL{P}{Q} = \sum_x P(x)\ln\frac{P(x)}{Q(x)} \tag{1}\label{kl}
$$

Both $\KL P Q$ and $\KL{P}{Q}$ should match equation $\eqref{kl}$.

Inline baseline check — $x_i^2 + \alpha = \sqrt{y}$ and ordinary text.

$$
\int_{-\infty}^{\infty} e^{-x^2}\,\mathrm{d}x = \sqrt{\pi}
$$

~~~tex
\renewcommand{\KL}[2]{WRONG}
~~~

The fenced example must not change $\KL{P}{Q}$.

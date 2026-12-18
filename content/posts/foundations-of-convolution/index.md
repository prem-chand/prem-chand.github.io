---
title: "Foundations of Convolution: The Building Blocks of CNNs"
description: "A deep dive into the mathematical foundations of convolution operations, from discrete convolution to receptive fields and translation equivariance"
date: 2026-01-17T10:00:00+00:00
draft: false
slug: "foundations-of-convolution"
image: ""
categories:
  - Deep Learning
  - Tutorial
tags:
  - CNN
  - Convolution
  - Neural Networks
  - Computer Vision
  - Mathematics
  - Machine Learning
---

Convolutional Neural Networks (CNNs) changed computer vision. Their power comes from a simple mathematical operation: convolution. This post explains the foundations of CNNs, from the mathematical definition to the properties that make them effective for image processing.

## Discrete Convolution

Convolution is a mathematical operation that combines two functions to make a third function. Deep learning uses **discrete convolution**, because digital images have discrete pixel values.

### 1D Convolution

For a 1D input signal $x$ and a kernel (filter) $w$, the discrete convolution is:

$$(x * w)[i] = \sum_{k} x[i-k] \cdot w[k]$$

The kernel slides across the input. At each position, the operation computes a weighted sum.

**Example:** The input is `[1, 2, 3, 4, 5]` and the kernel is `[1, 0, -1]`:

```
Position 0: 1×(-1) + 2×0 + 3×1 = 2
Position 1: 2×(-1) + 3×0 + 4×1 = 2
Position 2: 3×(-1) + 4×0 + 5×1 = 2
```

This kernel computes the difference between adjacent elements. It is a simple edge detector.

### 2D Convolution

For images, the operation extends to two dimensions:

$$(X * W)[i,j] = \sum_{m} \sum_{n} X[i-m, j-n] \cdot W[m, n]$$

The kernel slides across both the height and the width.

## Cross-Correlation and Convolution

CNNs do not use true convolution. They use **cross-correlation**.

The two operations differ in one step:

- **Convolution:** flips the kernel before it slides.
- **Cross-correlation:** uses the kernel as it is.

$$(X \star W)[i,j] = \sum_{m} \sum_{n} X[i+m, j+n] \cdot W[m, n]$$

The indices use `+` signs, not `-` signs. True convolution flips the kernel horizontally and vertically before the operation.

**Why CNNs still use the name "convolution"**

The kernels are *learned*, not designed by hand. If the network needs a flipped version of a pattern detector, it learns the flipped weights directly. The mathematical difference does not change what the network can learn. It changes only which weights the network learns to get the same result.

`torch.nn.Conv2d` performs cross-correlation. This convention is universal in deep learning.

## Padding: Controlling Output Dimensions

When a 3×3 kernel slides across a 5×5 image, the output shrinks to 3×3. The kernel cannot be centered on the edge pixels without going out of bounds. **Padding** solves this problem.

### Types of Padding

**Valid Padding (No Padding)**
- No padding is added.
- The output is smaller than the input.
- Output size: $(n - k + 1)$, where $n$ is the input size and $k$ is the kernel size.

**Same Padding**
- Pad so that the output has the same spatial dimensions as the input.
- For a 3×3 kernel, add 1 pixel of padding on each side.
- Padding amount: $\lfloor k/2 \rfloor$ on each side.

**Full Padding**
- Pad so that every kernel position visits every input pixel.
- The output is larger than the input.
- Padding amount: $k - 1$ on each side.

## Stride: Controlling the Step Size

**Stride** is the number of pixels that the kernel moves at each step. With a stride of 1, the kernel moves one pixel at a time. With a stride of 2, it skips every other position.

**Output size formula:**

$$\text{output size} = \lfloor \frac{n + 2p - k}{s} \rfloor + 1$$

where:
- $n$ = input size
- $p$ = padding
- $k$ = kernel size
- $s$ = stride

**Example calculations:**
- Input: 32×32, Kernel: 3×3, Padding: 1, Stride: 1 → Output: 32×32
- Input: 32×32, Kernel: 3×3, Padding: 1, Stride: 2 → Output: 16×16
- Input: 224×224, Kernel: 7×7, Padding: 3, Stride: 2 → Output: 112×112

A stride greater than 1 is a common way to downsample feature maps without pooling layers.

## Receptive Field

The **receptive field** of a neuron is the region of the original input that affects its activation. Receptive fields are important for the design of effective CNN architectures.

### Single-Layer Receptive Field

For a single convolutional layer with kernel size $k$, each output neuron has a receptive field of $k \times k$ pixels.

### Multi-Layer Receptive Field

Receptive fields grow as you stack convolutional layers. For $L$ layers with kernel size $k$ and stride 1:

$$\text{RF} = 1 + L \times (k - 1)$$

**Example:** three 3×3 convolutional layers:
- After layer 1: RF = 3×3
- After layer 2: RF = 5×5
- After layer 3: RF = 7×7

For this reason, a stack of small kernels is preferred to one large kernel. Three 3×3 layers have the same receptive field as one 7×7 layer, but with:
- Fewer parameters: $3 \times (3^2) = 27$ vs $7^2 = 49$
- More non-linearities (one ReLU per layer)
- More expressive power

### With Stride

When the stride $s > 1$, the receptive field grows faster:

$$\text{RF}_l = \text{RF}_{l-1} + (k_l - 1) \times \prod_{i=1}^{l-1} s_i$$

For this reason, early layers in CNNs often use stride-2 convolutions. These layers expand the receptive field quickly and reduce the spatial dimensions.

## Parameter Sharing

Convolutional layers use **parameter sharing**, and fully connected layers do not. A convolutional layer applies the same kernel weights at every spatial location.

### Why Parameter Sharing Matters

Consider a 224×224 RGB input image:

**Fully Connected Layer:**
- Input neurons: 224 × 224 × 3 = 150,528
- With 1000 output neurons: 150,528 × 1000 = 150 million parameters

**Convolutional Layer (3×3 kernel, 64 output channels):**
- Parameters: 3 × 3 × 3 × 64 = 1,728 parameters

This is a reduction of almost 100,000×. The reduction comes from two assumptions:

1. **Local connectivity:** each output neuron connects only to a small region of the input.
2. **Parameter sharing:** the same pattern detector is applied at every location.

These assumptions encode prior knowledge about images: useful patterns (edges, textures, objects) can appear anywhere in an image, and the network should detect them at any position.

## Translation Equivariance

Parameter sharing gives CNNs an important property: **translation equivariance**.

**Definition**

If you shift the input, the output shifts by the same amount. For example, a cat detector fires at position (10, 20) in an image. If you shift the whole image 5 pixels to the right, the detector fires at position (15, 20).

In mathematical form:

$$f(T_x(I)) = T_x(f(I))$$

where $T_x$ is a translation operator and $f$ is the convolution operation.

**Benefits**

- A feature detector that is trained to find vertical edges finds them *anywhere* in the image.
- The network does not need separate detectors for "vertical edge at top-left" and "vertical edge at bottom-right".
- This **inductive bias** makes CNNs data-efficient for vision tasks.

**Note:** These operations break translation equivariance:
- Stride > 1 (aliasing effects)
- Padding (edge effects)
- Pooling with stride > 1

Some modern architectures use techniques such as anti-aliased downsampling to better keep equivariance.

## Forward Pass

This section gives the complete forward pass for a convolutional layer with:
- Input: $X$ of shape $(N, C_{in}, H, W)$ (batch size, input channels, height, width)
- Kernel: $W$ of shape $(C_{out}, C_{in}, k_H, k_W)$
- Bias: $b$ of shape $(C_{out},)$

The output $Y$ has shape $(N, C_{out}, H_{out}, W_{out})$:

$$Y[n, c_{out}, i, j] = b[c_{out}] + \sum_{c_{in}=0}^{C_{in}-1} \sum_{m=0}^{k_H-1} \sum_{n=0}^{k_W-1} W[c_{out}, c_{in}, m, n] \cdot X[n, c_{in}, i \cdot s + m, j \cdot s + n]$$

Each output channel is the sum of the convolutions over all input channels, plus a bias term.

## Backward Pass: Computing Gradients

Training needs the gradients with respect to the weights and with respect to the input.

### Gradient with Respect to Weights

$$\frac{\partial L}{\partial W[c_{out}, c_{in}, m, n]} = \sum_{i,j} \frac{\partial L}{\partial Y[c_{out}, i, j]} \cdot X[c_{in}, i \cdot s + m, j \cdot s + n]$$

This is also a convolution. To get the gradient with respect to the weights, convolve the input with the upstream gradient.

### Gradient with Respect to Input

$$\frac{\partial L}{\partial X[c_{in}, i, j]} = \sum_{c_{out}} \sum_{m,n} \frac{\partial L}{\partial Y[c_{out}, \lfloor\frac{i-m}{s}\rfloor, \lfloor\frac{j-n}{s}\rfloor]} \cdot W[c_{out}, c_{in}, m, n]$$

This is a **transposed convolution** (also called deconvolution or fractionally-strided convolution). The gradient flows backward through the convolutional layer: the upstream gradient is convolved with the *flipped* kernel.

## Implementing 2D Convolution from Scratch

The NumPy code below implements the forward and backward passes:

```python
import numpy as np

def conv2d_forward(X, W, b, stride=1, padding=0):
    """
    Forward pass for 2D convolution.

    Args:
        X: Input of shape (N, C_in, H, W)
        W: Weights of shape (C_out, C_in, kH, kW)
        b: Bias of shape (C_out,)
        stride: Stride for the convolution
        padding: Zero-padding added to both sides

    Returns:
        Output of shape (N, C_out, H_out, W_out)
    """
    N, C_in, H, W_in = X.shape
    C_out, _, kH, kW = W.shape

    # Calculate output dimensions
    H_out = (H + 2 * padding - kH) // stride + 1
    W_out = (W_in + 2 * padding - kW) // stride + 1

    # Apply padding
    if padding > 0:
        X_padded = np.pad(X, ((0, 0), (0, 0), (padding, padding), (padding, padding)))
    else:
        X_padded = X

    # Initialize output
    Y = np.zeros((N, C_out, H_out, W_out))

    # Perform convolution
    for n in range(N):  # For each sample in batch
        for c_out in range(C_out):  # For each output channel
            for i in range(H_out):  # For each output row
                for j in range(W_out):  # For each output column
                    # Extract the receptive field
                    h_start = i * stride
                    w_start = j * stride
                    receptive_field = X_padded[n, :, h_start:h_start+kH, w_start:w_start+kW]

                    # Compute weighted sum across all input channels
                    Y[n, c_out, i, j] = np.sum(receptive_field * W[c_out]) + b[c_out]

    return Y


def conv2d_backward(dY, X, W, stride=1, padding=0):
    """
    Backward pass for 2D convolution.

    Args:
        dY: Upstream gradient of shape (N, C_out, H_out, W_out)
        X: Input from forward pass of shape (N, C_in, H, W)
        W: Weights of shape (C_out, C_in, kH, kW)
        stride: Stride used in forward pass
        padding: Padding used in forward pass

    Returns:
        dX: Gradient w.r.t. input
        dW: Gradient w.r.t. weights
        db: Gradient w.r.t. bias
    """
    N, C_in, H, W_in = X.shape
    C_out, _, kH, kW = W.shape
    _, _, H_out, W_out = dY.shape

    # Apply padding to input
    if padding > 0:
        X_padded = np.pad(X, ((0, 0), (0, 0), (padding, padding), (padding, padding)))
    else:
        X_padded = X

    # Initialize gradients
    dX_padded = np.zeros_like(X_padded)
    dW = np.zeros_like(W)
    db = np.zeros_like(W.shape[0])

    # Compute gradients
    for n in range(N):
        for c_out in range(C_out):
            for i in range(H_out):
                for j in range(W_out):
                    h_start = i * stride
                    w_start = j * stride

                    # Gradient w.r.t. weights
                    dW[c_out] += dY[n, c_out, i, j] * X_padded[n, :, h_start:h_start+kH, w_start:w_start+kW]

                    # Gradient w.r.t. input
                    dX_padded[n, :, h_start:h_start+kH, w_start:w_start+kW] += dY[n, c_out, i, j] * W[c_out]

    # Gradient w.r.t. bias (sum over batch, height, width)
    db = np.sum(dY, axis=(0, 2, 3))

    # Remove padding from dX
    if padding > 0:
        dX = dX_padded[:, :, padding:-padding, padding:-padding]
    else:
        dX = dX_padded

    return dX, dW, db


# Test against PyTorch
if __name__ == "__main__":
    import torch
    import torch.nn as nn

    # Create test data
    np.random.seed(42)
    X_np = np.random.randn(2, 3, 8, 8).astype(np.float32)
    W_np = np.random.randn(16, 3, 3, 3).astype(np.float32)
    b_np = np.random.randn(16).astype(np.float32)

    # NumPy forward
    Y_np = conv2d_forward(X_np, W_np, b_np, stride=1, padding=1)

    # PyTorch forward
    conv = nn.Conv2d(3, 16, 3, stride=1, padding=1, bias=True)
    conv.weight.data = torch.from_numpy(W_np)
    conv.bias.data = torch.from_numpy(b_np)
    X_torch = torch.from_numpy(X_np)
    Y_torch = conv(X_torch)

    # Compare
    print(f"Max difference: {np.max(np.abs(Y_np - Y_torch.detach().numpy())):.6f}")
    print("Forward pass matches!" if np.allclose(Y_np, Y_torch.detach().numpy(), atol=1e-5) else "Mismatch!")
```

## Key Takeaways

1. **Convolution (cross-correlation) is the core operation.** It slides a kernel across an input to detect local patterns.

2. **Padding and stride control the output dimensions** and how thoroughly the layer processes the input.

3. **Receptive fields grow with network depth.** Deeper layers can capture larger patterns.

4. **Parameter sharing greatly reduces the number of parameters.** The layer uses the same weights at every spatial location.

5. **Translation equivariance** means that the network detects patterns at any position. This is a strong inductive bias for vision.

6. **The backward pass is also a convolution**, so gradients are efficient to compute.

You need these foundations before you study advanced architectures such as ResNet or applications such as object detection. The rest of the CNN material builds on this mathematical framework.

## Next Post

The next post covers **CNN Architecture Components**: pooling operations, batch normalization, and the design patterns of modern networks. It shows how these building blocks combine into feature extractors.

---

*This post is part of my Deep Learning Fundamentals series. See the [CNN Learning Modules](/hf47f378tfgfwyegu83g/cnn_modules.html) for a complete learning path.*

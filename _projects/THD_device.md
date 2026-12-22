---
layout: page
title: Signal Distortion Measuring Device
description: Undergraduate Thesis Project
img: assets/img/projects/THD_device/thd_device.jpeg
importance: 1
category: work
related_publications: true
---

## System Requirements

- Input amplitude: $30mV$~$600mV$
- Input frequency: $1kHz$~$100kHz$
- THD measurement error: $\Delta=\|THD_x-THD_o\| \leq 3\%$
- Display one period of the waveform
- Display the normalized amplitudes of the fundamental and harmonics up to the **5**th
- Display $THD_x$, one period of the waveform, and the normalized harmonic amplitudes on a smartphone

## Automatic Gain Control (AGC) Circuit

Automatic gain control (**AGC**) is a closed-loop [feedback](https://en.wikipedia.org/wiki/Feedback) regulating circuit in an [amplifier](https://en.wikipedia.org/wiki/Amplifier) or chain of amplifiers, the purpose of which is to maintain a suitable signal amplitude at its output, despite variation of the signal amplitude at the input. The average or peak output signal level is used to dynamically adjust the [gain](<https://en.wikipedia.org/wiki/Gain_(electronics)>) of the amplifiers, enabling the circuit to work satisfactorily with a greater range of input signal levels. It is used in most [radio receivers](https://en.wikipedia.org/wiki/Radio_receiver) to equalize the average volume ([loudness](https://en.wikipedia.org/wiki/Loudness)) of different radio stations due to differences in received [signal strength](https://en.wikipedia.org/wiki/Signal_strength), as well as variations in a single station's radio signal due to [fading](https://en.wikipedia.org/wiki/Fading). Without AGC the sound emitted from an [AM](https://en.wikipedia.org/wiki/Amplitude_modulation) [radio](https://en.wikipedia.org/wiki/Radio) receiver would vary to an extreme extent from a weak to a strong signal; the AGC effectively reduces the volume if the signal is strong and raises it when it is weaker. In a typical receiver the AGC feedback control signal is usually taken from the [detector](<https://en.wikipedia.org/wiki/Detector_(radio)>) stage and applied to control the gain of the IF or RF amplifier stages.

--- From [Wikipedia](https://en.wikipedia.org/wiki/Automatic_gain_control)

### AGC Specifications

Per the requirements, the AGC must operate over $1kHz$~$100kHz$ and $30mV$~$600mV$. The module was therefore tested against the following specifications:

- Input: single-frequency sine wave.
- Frequency: $1kHz$~$100kHz$ in $1kHz$ steps.
- Amplitude: $30mV$~$600mV$ in $5mV$ steps at each frequency.
- Output: $Vpp = 3.3V$, $Vmin \gt 0V$, error $\lt 15\%$.
- 11,500 test points in total.

### AD603

[AD603](https://www.analog.com/cn/products/ad603.html#product-overview) is a low-noise, voltage-controlled amplifier for RF and IF automatic gain control (AGC) systems. It provides accurate, pin-selectable gain ranges of $-11 dB$ to $+31 dB$ with a $90 MHz$ bandwidth, or $+9 dB$ to $+51 dB$ with a $9 MHz$ bandwidth; any intermediate range can be set with a single external resistor. Its input-referred noise spectral density is only $1.3nV/\sqrt{Hz}$, and it consumes $125 mW$ from the recommended $\pm 5V$ supplies.

The gain is linear in $dB$, precisely calibrated, and stable over temperature and supply voltage. It is controlled through a high-impedance ($50 M\Omega$), low-bias-current ($200 nA$) differential input with a scaling factor of $25 mV/dB$, so only $1 V$ of control voltage is needed to span the central $40 dB$ of the gain range. A $1 dB$ over- and under-range is provided regardless of the selected range, and the gain responds in under $1 \mu s$ to a $40 dB$ step.

The differential control interface accepts differential, single-ended positive, or single-ended negative control voltages. Multiple AD603s can be cascaded, with their gain-control voltages offset, to optimize the overall system signal-to-noise ratio (SNR).

<div class="row">
    <div class="row justify-content-center">
        <div class="col-sm-6 mt-3 mt-md-0">
            {% include figure.liquid loading="eager" path="assets/img/projects/THD_device/ad603.png" title="ad603" class="img-fluid rounded z-depth-1" %}
        </div>
    </div>
</div>
<div class="caption">
    $Vg$ is the gain-control voltage fed back from the downstream stage.
</div>

### Envelope Detection

To extract the amplitude of the AGC output $Vo$, we apply envelope detection.

<div class="row">
    <div class="row justify-content-center">
        <div class="col-sm-6 mt-3 mt-md-0">
            {% include figure.liquid loading="eager" path="assets/img/projects/THD_device/envelop_detection.png" title="envelop" class="img-fluid rounded z-depth-1" %}
        </div>
    </div>
</div>
<div class="caption">
    In the circuit above, the first op-amp stage tracks the amplitude of the input signal and charges capacitor $C2$. $R3$ and $C2$ form an RC network, so when the signal amplitude drops, $C2$ discharges through $R3$ at a rate set by the time constant $\tau=R3\cdot C2$.
</div>

<div class="row">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/THD_device/tau_over.png" title="tau_over" class="img-fluid rounded z-depth-1" %}
    </div>
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/THD_device/tau_good.png" title="tau_good" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="caption">
    An overly large time constant $\tau$ makes the discharge too slow, so $\tau$ must be chosen carefully. In the plots above, the green trace is the AGC output and the blue trace is the detected envelope.
</div>

It is clear that the circuit accurately tracks the envelope of the AGC output. With feedback from the downstream stage, the loop settles after a brief oscillation and keeps the output amplitude within the target range.

### Deriving the Feedback Signal

Once the amplitude of the AGC output is known, a linear op-amp stage produces an appropriate control voltage $Vg$ for the AGC.

<div class="row">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/THD_device/operate.png" title="operate" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="caption">
    The detected envelope is high-pass filtered and scaled by a voltage divider, then subtracted from a reference voltage; the result is fed back to the gain-control pin of the AD603.
</div>

### Adding a DC Bias

Because the microcontroller's analog inputs accept only a limited voltage range, a DC bias is added to the AC output of the AGC using a rail-to-rail op-amp, the OPA340.

<div class="row">
    <div class="row justify-content-center">
        <div class="col-sm-6 mt-3 mt-md-0">
            {% include figure.liquid loading="eager" path="assets/img/projects/THD_device/bias.png" title="bias" class="img-fluid rounded z-depth-1" %}
        </div>
    </div>
</div>
<div class="caption">
    DC bias circuit built around the rail-to-rail op-amp OPA340.
</div>

The waveforms before and after adding the DC bias are shown below:

<div class="row">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/THD_device/bias_wave.png" title="bias_wave" class="img-fluid rounded z-depth-1" %}
    </div>
</div>

### System Simulation

The complete circuit was simulated in LTspice, ADI's free SPICE simulator:

<div class="row">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/THD_device/system.png" title="system" class="img-fluid rounded z-depth-1" %}
    </div>
</div>

We ran a transient simulation lasting 150ms with a 1ms time step.

<div class="column">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/THD_device/system_wave.png" title="system_wave" class="img-fluid rounded z-depth-1" %}
    </div>
    <div class="caption">
        Waveforms at each node.
    </div>
</div>
<div class="column">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/THD_device/system_wave_detail.png" title="system_wave_detail" class="img-fluid rounded z-depth-1" %}
    </div>
    <div class="caption">
        Zoomed-in view after the loop settles; the white trace is the final output.
    </div>
</div>

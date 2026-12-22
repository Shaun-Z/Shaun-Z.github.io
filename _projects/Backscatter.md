---
layout: page
title: Cold Chain Temperature and Humidity Detection Tag
description: "'Internet+' Innovation and Entrepreneurship Competition"
img: assets/img/projects/backscatter/board.png
importance: 1
category: work
related_publications: true
---

## Backscatter Communication

Backscatter communication (BackCom) enables a node to transmit data over RF **without a battery or even an active transmitter**. Combined with wireless energy harvesting, BackCom can yield fully self-sustaining wireless nodes: as long as a sufficiently strong RF signal reaches the node, it can operate.

BackCom works by modulating the reflection of an incident RF wave (backscatter modulation); the reflected signal is then picked up by a dedicated receiver, known as a reader. The reflection is usually controlled by switching the load impedance of an antenna tuned to the carrier frequency. When the impedances are perfectly matched, the reflection coefficient is 0 and no wave is reflected; when they are fully mismatched, the reflection coefficient is 1 and the incident wave is completely reflected. These two states map to the bits 0 and 1, so information can be sent simply by toggling the antenna's matching network. Battery-free wireless nodes, or "tags", can be deployed in virtually any environment and queried by nearby readers, which both power the tags and exchange data with them. In multiple-access scenarios, a single reader can serve many tags scattered across the environment, allowing them to log data on demand or continuously.

<div class="row">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/backscatter/pcb.png" title="pcb" class="img-fluid rounded z-depth-1" %}
    </div>
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/backscatter/front.png" title="front" class="img-fluid rounded z-depth-1" %}
    </div>
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/projects/backscatter/back.png" title="back" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="caption">
    The hardware design drew on many open-source RF energy-harvesting circuits, as well as microcontroller reference designs from TI and the hobbyist community. The first version of the PCB was completed in about a week.
</div>

We explored two approaches:

1. Use the CC2640, a Bluetooth Low Energy (BLE) microcontroller (MCU), for active Bluetooth communication, with peripheral circuitry around the MCU for passive (backscatter) communication;
2. Use the AGLN020 FPGA with peripheral backscatter and energy-harvesting circuits to perform passive modulation, while an external source provides wireless power and the RF carrier.

- Option 1:
  - Wrote and adapted MCU firmware from the vendor's example code on a development board, achieving active Bluetooth communication and reading/transmitting the sensor's temperature and humidity data.
  - Researched RF energy-harvesting circuits, drew on existing MCU reference designs, and completed the first-version PCB.
  - Passive communication failed because the MCU's maximum interrupt frequency is far below the Bluetooth bit rate.
- Option 2:
  - Wrote Verilog code on the FPGA to construct Bluetooth packet frames.
  - Verified the waveform timing in simulation.
  - Completed the PCB design and assembled the board.
  - Flashed the board, used a high-power RF signal generator to supply the carrier, and captured the Bluetooth packets with a packet sniffer.
  - Debugged the code based on the captured packets.
  - Result: achieved passive communication on the FPGA, then migrated to the smaller AGLN020 to reduce resource usage.
  - Future work: improve energy-harvesting efficiency and the interaction between nodes and users.
- Patents:
  - CN114679715A, _A Connection-Based Bluetooth Low Energy Backscatter Communication Method_, published Jun. 28, 2022
  - CN114884596A, _An Energy-Aware Adaptive Bit-Rate Method, Device, and System for Backscatter Communication_, published Aug. 9, 2022

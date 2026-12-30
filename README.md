# Vision and Touch for Five-Finger Grasping

Jianru Gao

A vision-language model looks at three camera views, picks a grasp point and sets nine numbers that shape the hand. A tactile controller adjusts the fingers 50 times per simulated second to resist slip, respond to pushes and limit force.

**Simulation only.** Training used MuJoCo Warp. Physical evaluations used native MuJoCo 3.3.6. Hardware transfer has not been tested.

[Technical report (PDF)](docs/technical_report.pdf) · [Project page](https://Gaojr-2024.github.io/visuotactile-dexgrasp/) · [Web report](https://Gaojr-2024.github.io/visuotactile-dexgrasp/report.html?lang=en) · [中文报告](https://Gaojr-2024.github.io/visuotactile-dexgrasp/report.html?lang=zh)

## Watch the experiments

| Experiment | Video | What to look for |
| --- | --- | --- |
| Visual planning on external meshes | [Apple](docs/assets/apple.mp4) · [Bottle](docs/assets/bottle.mp4) · [Rigid sponge](docs/assets/sponge.mp4) | Three of six passed. The coffee bottle, snack box and hammer failed. |
| Supplied grasps on held-out IDs | [Snowman](docs/assets/snowman.mp4) · [Toy car](docs/assets/car.mp4) · [Can](docs/assets/can.mp4) | Nine of twelve passed after screening out a high-force bowl lift. [All trials](docs/assets/heldout.csv) |
| Elastic shell cup | [Four control settings at +650 g](docs/assets/cup_compare.mp4) | At this selected pose the tactile policy held for 1.2 s. The masked controller dropped the cup during the hold. The stiff grasp dropped it before loading. Without the policy, the hand failed to lift the cup. [Load sweep](docs/assets/cup_loads.csv) |
| Compliant pad | [+200 g](docs/assets/ramp200.mp4) · [+250 g](docs/assets/ramp250.mp4) | Force increased over 0.5 s. Delaying a sudden load also improved stability. [75 trials](docs/assets/ramp.csv) |

The last three experiments use supplied grasps. Added weights are equivalent downward forces. The cup and pad model reversible deformation. A stable lift cannot establish material safety.

## Models, Architecture & Setup

- **High-level planner (VLM brain)**: Closed-weight frontier VLM (`gpt-6.3-astra`) running zero-shot multi-turn planning across 3 calibrated RGB-D views and 8 surface marks for all completed evaluations; open-weight `Qwen2.5-VL-7B / Qwen3-VL-8B` (LoRA SFT + online physics Dr. GRPO) is planned as the next stage (not yet trained).
- **Low-level controller (50 Hz tactile cerebellum)**: Temporal `Conv1D + MLP` ingesting 4-frame (80 ms) 6-zone 3-axis fingertip/palm tactile history + hand proprioception & actuator state + task condition, outputting 22-joint bounded position residuals + 5-finger dynamic stiffness scales; distilled via **DAgger** from a privileged teacher trained with **Asymmetric PPO** across 3,072 parallel MuJoCo Warp GPU environments.
- **Simulation, hand & data**: MuJoCo 3.3.6 (pure simulation) · 22-DoF / 18-actuated Shadow Hand · 3 fixed calibrated RGB-D cameras (zero object pose oracle) · Dexonomy (31 grasp types, 62,000 grasps; 9D PCA fitted on 49,600 training poses only) + 6 external unseen household objects (adapted from Stanford `vlm-scaffolding` meshes).

![A simulated Shadow Hand lifts an apple in two camera views](docs/assets/apple.gif)

## What happened when the hand missed?

Only the little finger registered contact. The model inspected the changed scene and shifted a fresh plan by 28 mm. On the next attempt, all five fingers registered contact and the object rose 145 mm.

![Two attempts on the same tabletop object](docs/assets/retry.gif)

## What the numbers mean

| Question | Evidence | Boundary |
| --- | --- | --- |
| Can a model select its own grasp? | In a complete matched 2×2 factorial study across both scenes (4 arms × 24 tasks = 96 trials), depth marks + 9D synergy achieved **12/24 (50.0%)** strict and **12/24 (50.0%)** ≤150 N healthy (8/12 floating + 4/12 tabletop), vs. **7/24 (29.2%; 6/24 ≤150 N, +25.0 pp healthy, p = 0.0703)** for depth marks + direct 22-joint control, **9/24 (37.5%; 8/24 ≤150 N)** for RGB-only + 9D synergy, and **2/24 (8.3%; 0/24 ≤150 N, p = 0.00195 / 0.00049)** for RGB-only + direct 22-joint. Crucially, depth marks + nudging rescued 22-joint control in free space (2/12 → 7/12) yet still scored **0/12 (0% lifted)** on tabletop, whereas 9D synergy unlocked **4/12 (33.3%)** tabletop success with fewer turns (5.92 vs. 7.00). In a separate 250-trial interface-selection study with reference wrist poses (5 interfaces × 50 tasks), pure 9D PCA led at 28/50 (56.0%) vs. 15/50 (30.0%) for direct 22-joint control (p = 0.004 on the matched 30-trial subset). | The 24-trial 2×2 factorial matrix cleanly separates depth marks/nudging from 9D synergy on identical tasks and frozen tactile cerebellum; the 250-trial study used reference wrist poses to isolate action-interface selection. |
| Can touch replace privileged teacher inputs? | The teacher passed 438/640. The frozen student passed 427/640 (66.72%) clean and 424/640 (66.25%) noisy; zeroing its touch channels dropped strict success to 331/640 (51.72%, −15.0 pp, p = 1.98e-22), and static stiffness prior, tactile PD, open-loop and random hand postures all scored 31.25%–33.28%. | These 640-trial tests start from dataset grasps. The student reads only joint, touch, phase and task inputs. |
| Does tactile control help on autonomous visual plans? | Replaying 29 executed unprivileged visual-planner trials across four controllers gave 13/29 (44.8%) strict with learned touch vs 9/29 (31.0%) touch-zeroed and 5/29 (17.2%) for tactile PD and open-loop (+27.6 pp, p = 0.0215). On 50 earlier pairs with reference wrist poses, online touch gave +18 pp over replay (p = 0.0352; +16 pp, p = 0.0574 after 150 N screen). | Unprivileged replay tests the frozen controller directly on autonomous plans without reference grasps; the historical 50-pair comparison mixed online replanning with reference initialization. |
| Does the planner transfer to external unseen objects? | Zero-shot tabletop evaluation on six unseen household meshes from Stanford `vlm-scaffolding` executed 6/6 and passed 3/6 (50.0%)—apple (34.2 N), water bottle (19.3 N) and sponge (23.35 N; 120.2 mm lift, 2.24 mm slip, 7.38° rot)—all with peak finger forces below 35 N. | The tabletop task differs from the original Stanford protocol. The sponge is a rigid mesh. A 150 N screen is applied across simulation studies to flag jamming artifacts. |

[Review 72 trial records](docs/assets/pilot.csv) · [Inspect the animated 9-axis hand synergies](docs/assets/pca9d_axes.gif) · [PCA representation & transfer](docs/assets/chart_pca_representation.png) · [250-trial 5-interface ablation](docs/assets/chart_interface_5arm_250.png) · [640-trial tactile ablation](docs/assets/chart_cerebellum_640.png) · [PPO & DAgger curves](docs/assets/chart_ppo_dagger_curves.png) · [Unprivileged replay](docs/assets/chart_unprivileged_replay.png)

The partition keys do not overlap. A separate byte comparison found five cross-split mesh file pairs, including three between training and test. The affected IDs were absent from the 50- and 24-trial planning evaluations. The report describes the remaining uncertainty in the controller evaluation.

## Step 4 · Work in progress

On 107 planner turns, the proposed Ora-Synergy representation averaged 41.6 action tokens with the Qwen2.5-VL tokenizer. Compact JSON averaged 108.3. Of 14 previously successful plans, 10 survived 17-level quantization and 11 survived 21-level quantization. [Quantization study](docs/assets/chart_ora_codec_sweep.png)

The next experiments will lock held-out tasks, export matched training trajectories, fine-tune Qwen-VL with LoRA, train online with Dr. GRPO in simulation and compare both action formats on the same tasks. The open planner has not been trained.

## Preview

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1 --directory docs` and open http://127.0.0.1:8000/. This portfolio contains the paper, bilingual site and selected measurements. Training data, checkpoints and private logs stay outside the publication bundle.

# When is the shop caught up? Three clocks for order recovery

**Viorel Brisc** · Founder & CEO of [LiMiT](https://www.limit.ro/) · [Professional profile](https://www.limit.ro/viorel-brisc.html)  
LiMiT engineering research · 25 December 2026 · Reproducible simulation, version 1

A shop keeps accepting ten orders a minute while its fulfilment worker is offline for half an hour. When the worker restarts, 300 orders are waiting. If it can handle 12 orders a minute, **the original 300 finish in 25 minutes, but the queue takes 150 minutes to clear**. At the half-hour check, there are still 240 orders waiting. Every one of them arrived after restart.

This is a fictional shop. The numbers describe a deterministic model, with no customer observations, live outages or estimates of industry performance.

## The question for an incident lead

When the team says “recovered”, ask which milestone it has observed.

1. **The worker restarted.** It can process new work again. This is minute zero below.
2. **The orders accepted during the outage are done.** Check the last order in the original group.
3. **The queue caught up.** Check how many orders are still waiting and whether the queue grows again under the next expected load.

The distinction affects the customer message. At minute 25 in the example, the team can say it finished the original orders. It would be premature to say there are no delays.

## Experiment 1 · Change processing capacity

Orders arrive at a steady ten per minute before and after restart. Times are minutes **after** restart. Add 30 minutes to measure from the start of the interruption.

| Orders processed per minute at full capacity | Original group done | Orders waiting at minute 30 | Queue first empty |
| ---: | ---: | ---: | ---: |
| 10 | 30 | 300 | Never at these rates |
| 11 | 28 | 270 | 300* |
| 12 | 25 | 240 | 150 |
| 15 | 20 | 150 | 60 |
| 20 | 15 | 0 | 30 |

\* The simulation stops at 180 minutes. The 300-minute result is a calculation beyond that window. With constant rates, divide the starting backlog by **capacity minus incoming orders per minute**, rounding up. A positive backlog persists when the two rates are equal. For the original group alone, divide by full capacity and round up because those orders go first.

Increasing capacity from 12 to 15 orders per minute cuts the modelled catch-up time from 150 to 60 minutes. The additional three slots raise spare capacity from two to five orders a minute. Actual staffing or infrastructure requirements cannot be inferred from those figures.

## Experiment 2 · Keep the volume, change the timing

All three runs start with 300 queued orders. Each receives 600 new orders during the next hour and can process 15 per minute. From minute 61 onward, all receive ten per minute.

| Arrivals per minute, first and second half-hours | Original group done | Waiting at minute 30 | First empty minute | Empty from this minute through minute 180 |
| --- | ---: | ---: | ---: | ---: |
| 10 then 10 | 20 | 150 | 60 | 60 |
| 20 then 0 | 20 | 450 | 60 | 60 |
| 0 then 20 | 20 | 0 | 20 | 90 |

**The earliest all-clear gave the latest sustained recovery.** In the late surge, the queue empties at minute 20. The worker then has ten minutes of unused capacity. That capacity cannot be saved for later. At minute 60, 150 orders are waiting and it takes 30 more minutes to clear them. The 90-minute point is visible in hindsight, not a guarantee about future traffic.

## Run this as a tabletop exercise

Ask operations to identify the last order accepted before restart. Ask customer support to draft a status message at minute 30 for each demand pattern. Then give both teams the next half-hour of traffic. Would they change the message? In a real exercise, also check the age of the oldest waiting order, confirm downstream receipt and reconcile duplicate or missing records before closing the incident.

## Method and limits

A single first-in, first-out queue starts with 300 equal-sized jobs. Each simulated minute adds arrivals, processes up to the stated capacity and samples the remainder. Empty means zero at the end of that minute. Every job succeeds once. No retries, priority orders, batching delays, cancellations, inventory limits or downstream failures are modelled. Emptying this queue does not prove shipment or payment. The exercise isolates timing and spare capacity. It makes no claim about the cause of the interruption.

This is an original worked example of an established queueing principle. For related operational context, see [Amazon Builders’ Library on queue backlogs](https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/). The example inputs and outputs above are LiMiT’s own scenarios. AI assistance was used to draft the note, implement the model and cross-check the calculations.

## Reproduce the seven runs

Save the following as `order-recovery.cjs` and run `node order-recovery.cjs`. Output is CSV. The last two columns give the start of the final empty stretch and the maximum queue depth including the starting backlog. Values beyond the observation window are reported as `>180`.

```js
// Run with Node.js. No network, packages or customer data.
const outage = 30, rate = 10, limit = 180
const cases = [
  ["steady", 10], ["steady", 11], ["steady", 12],
  ["steady", 15], ["steady", 20], ["early", 15], ["late", 15]
]
console.log("load,capacity,old_done_min,queue_at_30,first_empty_min,last_nonempty_plus_one,peak_end_queue")
for (const [load, capacity] of cases) {
  let queue = outage * rate, old = queue, peak = queue
  let oldDone, at30, firstEmpty, lastBusy = 0, arrivals = 0, processed = 0
  for (let t = 1; t <= limit; t++) {
    let count = rate
    if (load !== "steady" && t <= 60) {
      count = (t <= 30) === (load === "early") ? 20 : 0
    }
    arrivals += count
    queue += count
    const done = Math.min(capacity, queue)
    queue -= done
    processed += done
    old = Math.max(0, old - done)
    if (old === 0 && oldDone === undefined) oldDone = t
    if (queue === 0 && firstEmpty === undefined) firstEmpty = t
    if (queue > 0) lastBusy = t
    if (t === 30) at30 = queue
    peak = Math.max(peak, queue)
    if (processed + queue !== outage * rate + arrivals) throw Error("Order count mismatch")
  }
  if (arrivals !== rate * limit) throw Error("Unequal total arrivals")
  const staysEmpty = lastBusy === limit ? ">180" : lastBusy + 1
  console.log([load, capacity, oldDone, at30, firstEmpty ?? ">180", staysEmpty, peak].join(","))
}
```

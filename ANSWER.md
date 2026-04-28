# Submission Alex Lee (Backend Engineer)

Here is an overview of my submission for the Backend Engineer position. This
GraphQL server covers the four requested features of calculating the energy
per transaction, energy per day, caching, and energy per wallet using a
simple formula of 4.56 KwH per byte. The two main features of this solution
are using a cache layer and an async job runner layer. Both of these help 
with information retrieval and not triggering 429 errors when querying
the Blockchain API. Below I summarize my design decisions and also make 
recommendations for further improvements if this were to become a full
fledged service.

## Setup

Part of the submission is using Redis as a cache layer, and I'm pulling it in
through Docker. My docker version is below.

- Docker: `Docker version 28.0.4, build b8034c0`

I know that Lambda functions are finicky at best and at worst a great way to create
some amount of chaos when trying to service back consistent results. Caching things
like connection strings (hence the switch to Redis) is fine, but actual switching
to connection pooling would be in production if there's a larger scale of Lambdas. So, 
to run Redis you can use `yarn redis:up` and then run `yarn start`. Once you're
done you can run `yarn redis:down` to tear down the Redis instance.

## Calling Endpoints

There are 4 GraphQL Resolvers that have been added to the repo:

* energyPerDay

```bash
curl -X POST http://localhost:4000/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query { energyPerDay(lastDays: 5) { date totalEnergy } }"                                                            
  }'

{"data":{"energyPerDay":[{"date":"2026-04-27","totalEnergy":36893240.879999995},{"date":"2026-04-26","totalEnergy":35885376},{"date":"2026-04-25","totalEnergy":26116150.56},{"date":"2026-04-24","totalEnergy":38428893.839999996},{"date":"2026-04-23","totalEnergy":38109844.32}]}}
```

* energyPerTransaction

```bash
curl -X POST http://localhost:4000/graphql \                           
  -H "Content-Type: application/json" \
  -d '{
    "query": "query { energyPerTransaction(blockHash: \"0000000000000bae09a7a393a8acded75aa67e46cb81f7acaa5ad94f9eacd103\") { transactionHash energy } }"
  }'

{"data":{"energyPerTransaction":[{"transactionHash":"5b09bbb8d3cb2f8d4edbcf30664419fb7c9deaeeb1f62cb432e7741c80dbe5ba","energy":766.0799999999999},{"transactionHash":"7fec6bd918ee43fddebc9a7d976f3c6d31a61efb4f27482810a6b63f0e4a02d5","energy":1181.04},{"transactionHash":"a9300383c7b0f5fc03d495844420f25035c34c4c1abb0bdb43fed1d491bbb5e2","energy":1176.4799999999998},{"transactionHash":"956365e81276bea27acc4278c90481a2c178b402ed988e976e205fb0e28c1ebc","energy":1171.9199999999998},{"transactionHash":"505b42ec5e8499843ae3ad6f56f66ce52025d37205df19fb5777179d407b2978","energy":1171.9199999999998},{"transactionHash":"22cdca7a187a893c4e4409ae0c287a3405e7d1e1ca6693a415e8b0c82cf09a2c","energy":1016.8799999999999},{"transactionHash":"e6e792f8a1f3cf98ea4576ec430e5bef74c074056c531ab9d454a03b84791982","energy":1176.4799999999998},{"transactionHash":"051986af765cd6392d3adce667986639dafbf28edeebdd3e8795724d29be00b3","energy":1176.4799999999998},{"transactionHash":"fd620941d72497acf6b3294fe5a539fde302638f0dffdfa1a439cbc8f436be53","energy":1171.9199999999998},{"transactionHash":"8978504ce06faf8faab517dce04038998541a6e693b997446782089bf01b6258","energy":1992.7199999999998},{"transactionHash":"c4af2dfd69e7faeba1875bc2b71ab603dc1205abfc7f2a0c2b571548f1b013da","energy":5125.44},{"transactionHash":"c894d9045886c600bd0330b799846684071210b98c3b68ae52c56207fcb5ff00","energy":1181.04},{"transactionHash":"584efaa0b56ac226eb2c484c1ba781c9ef930492a4fed26e170b928dd4e5d85b","energy":2001.84},{"transactionHash":"29d26dc14ccd8b77a2f1e8ebfa8e5f929cf8a18ec561996979f32864b60ded88","energy":1181.04},{"transactionHash":"97c032354fd93437b7697fde1fad8d3b6e24e7ce226db1f96107cdb135363542","energy":1181.04},{"transactionHash":"2c92fc4875abcceea6ebacea45ede9203b873cc2d9a05d3b4ca00e518e25ef60","energy":8559.119999999999},{"transactionHash":"1ff66038141233f3a01d89011d109a626a11991c1217b1ffcc0150d31f1dc372","energy":1181.04},{"transactionHash":"bee7a125993e4e70fcd5fdabf6fd61dfe54213d7c8c7c486d1ff019db1aa2d38","energy":1171.9199999999998},{"transactionHash":"c6b8da203b5359652049e7e585d1ed9163f61839fa3d1b1bc1aa68d9ae2b2946","energy":1171.9199999999998},{"transactionHash":"834b5547cfa4557c8a94a2208c679ea0d82ff905fa8d70f054f0e428b71e8905","energy":1176.4799999999998},{"transactionHash":"46f9af1f8642a2d62dff74f884a327432057cb9eb0ea638b4d06738dbd5033a4","energy":2813.52},{"transactionHash":"654d9eae4b7fdd62dad57e13fed45832df8719bd82f14914c5aea006c556b16d","energy":2813.52}]}}
```

* startWalletEnergyJob

```bash
curl -X POST http://localhost:4000/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { startWalletEnergyJob(address: \"1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F\") { requestId status } }"              
  }'

{"data":{"startWalletEnergyJob":{"requestId":"2f3b83dc-5dc7-45d7-a6d5-49894c5defb2","status":"PENDING"}}}%
```

* energyPerWalletResult

```bash
curl -X POST http://localhost:4000/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query { energyPerWalletResult(requestId: \"2f3b83dc-5dc7-45d7-a6d5-49894c5defb2\") { requestId status totalEnergy } }"
  }'

{"data":{"energyPerWalletResult":{"requestId":"2f3b83dc-5dc7-45d7-a6d5-49894c5defb2","status":"PENDING","totalEnergy":null}}}%
...
{"data":{"energyPerWalletResult":{"requestId":"2f3b83dc-5dc7-45d7-a6d5-49894c5defb2","status":"COMPLETED","totalEnergy":7888.8}}}%
```

The first two are simple Query resolvers that use GraphQL to then
dispatch requests to the blockchain API. While the second two resolvers
are a Mutation and a Query that registers a job to get the energy
for a wallet and then a second endpoint that accepts a requestId to see
if that job has completed (with the totalEnergy for transaction within
the original requested wallet). It is important to note that the totalEnergy
of a "PENDING" request is null by design and not an error. A potential
refactor there is to change the return type to handle not needing a
totalEnergy portion of the response.

## Additions to the Repo / Design Decisions

The core component of this problem is the above stated calculation of energy
per byte for a blockchain transaction. I specifically isolated this away
from all the resolvers and other portions of the code so that it can be
easily updated and changed as these calculations grow more complex or more
involved. This means that future devs can safely update and expand upon the
energy calculation section without needing to disentangle it from specific
GraphQL resolver types. 

I added a simple CI/CD that runs linting and testing PRs targeting `main`. This
can easily be extended to adding build and push of docker containers as well
as deploys into EKS / ECS depending on the runtime being used. It is currently
really simple where two parallel jobs are created with one running tests through
`jest` and another running linting and type checking.

One of the more interesting parts of the problem, as hinted above, is how to
handle caching of  requests for frequently requested data. I wanted to design
this so that the `Cache` is an abstract object that can easily be swapped
in and out depending on the needs of the team. I added an in-memory cache
(which doesn't really work for lambda but could be useful for local testing
depending on how local integration tests are done and what dependencies they
need) and a Redis cache (mostly because its quite trivial to spin up and down
with docker), but this can easily be extended to use DynamoDB if that is the
actual cache of choice in AWS.

Part of the cache is the decision of the TTL within the cache for gathering
daily information. My understanding blockchain is that transactions are immutable,
so once they get logged they should not change. This means that looking back to
previous days means that we can cache that information for a much longer time,
whereas the current day transactions will continually get added so the cache TTL
is much shorter there.

Building on this cache, creating the "get the amount of energy used by a wallet"
problem also posed some tough technical challenges. The amount of transactions
in a wallet is really large and we obviously don't want to hold onto the connection
for the entire time (if the backfilling of data for the energy per day is not
implemented, then it would make sense to update the energy per day calculation to
also use this job runner paradigm) since Lambda functions have a hard timeout of
15 minutes. Again, similarly with the `Cache`, I wanted the `Runner` to be
an abstract base class that makes it easy to extend to different architecture
choices (actual queueing system, passing the data off to another lambda function,
or something else). Currently the `Runner` accepts the `Cache` as the way to run
jobs, but again this can be swapped depending on the chosen architecture.

From a code structure standpoint, I have a preference for splitting the structure
between the resolvers (processing a request) and the underlying `lib` (running 
the business logic). This also includes adding "`Services`" into the context
so that the resolvers themselves don't need to instantiate any of these objects.
I believe that this gives the code a healthier long term structure such that new
resolvers can easily be created as well as new services to run any different 
energy calculations that are needed. To further add clarity, I chose to define
types within each specific `lib` in separate files for ease of use by any new
developers that need to take on this project. The idea being that a new developer
can open up the repo and see the separation of logic and traverse through the 
repo without needing to hunt for everything in massive files. Another important
point is that each one of the `cache`, `blockchainService`, `energyService`,
and `jobRunner` is also treated as something that is instantiated once in the
code to avoid issues with it getting reset in the context object. This is 
particularly salient for the `handler` set up for the wallet energy calculation.
The single instantiation allows the job to outlive the request lifecycle so that 
not everything relies on the context.

## Next Steps

Below are a few thoughts I had about next steps that this project could be taken 
longer term. 

### Remove the Max Blocks

One thing I did was to silently add a maxBlocks argument for both
the daily energy and energy per wallet queries. This was mostly to
speed up development because I didn't want to hit the 429s and 
have to wait a long time to retry my code. Of course this means that
what is returned from the API isn't currently 100% accurate, but this
is meant to show case how the structure of this project can continue
to grow in a production setting. Below I talk about backfilling the
data for the daily energy resolver, so that would make data retrieval
easier for historical data. Then the maxBlocks argument can be removed
from the daily energy for just the current date's data so it can
pull back everything that is needed (there is a soft handling of 
429 errors but that can also be improved to add exponential decay or
to switch the resolver to use the `jobRunner` discussed in the next 
section). Obviously, the harder endpoint is the energy of the a full
wallet's transaction. The endpoint from the API returns paginated
transactions, so I would need to implement a `getAllTransactions`
function that can pull from the API until no more transactions are
found for the particular wallet. This is not to say that this is an
easy implementation, but with the design of separating out the
`jobRunner`, it is more feasible because all that logic is pulled out
of the actual resolver code.

### JobRunner Improvements

Efforts were made to dedup jobs so multiple long running high compute jobs are
not triggered at the same time, but this is a coarse pass and does not scale well.
The deduping is done with the `createJob` function and I write a key to a specific
job ID using the requested address wallet. This is checked prior to triggering a
new job being created by the `Runner`. I'm again using the cache here but there
are issues with race-conditions triggering two jobs at the same time. There is
no consideration of the state of the job either. Jobs can fail or succeed for
a number of different reasons and if the cache holds onto this job information, we
could be returning back information that is out of date. This also leads into the
next point about how information might get updated. If we have a different
formula or there are API version updates that fix data gaps, this cache can
again return back problematic data.

Another improvement point is that I am explicitly having the job get created and
then immediately forgotten (`processJob(id).catch(console.error)`), which is fine
for a small POC, but should not be done in production. If a queueing system is
actually used, retries and a dead-letter queue should be set up to handle job
failures.

### Backfill Data

From a process standpoint, I think it would be useful to create a
backfill for information requested that is requested for the energyPerDayResolver.
Currently, I am trying to cache the information that is requested because I don't
know what this endpoint usage will look like. Obviously it's currently not setup to
handle long-range requests (i.e. for the past year), but if that data is needed
that data should really be backfilled into a database as it should not change 
and can be more easily serviced back to users.

### Further Testing and CI/CD Improvements

The tests in this repo are a first pass made with Claude (though verified
by myself that they are working properly) and there isn't full
coverage (the Redis cache or the JobRunner). This testing can (and should) be
expanded if this becomes a real production project. Adding something like 
a Justfile into the repo to take the place of running `yarn redis:up` prior to
launching the app will also make it eaiser to create full integration tests
because the local infrastructure can be built up and torn down more systematically.
This also improves the CI because more integration tests can be run and further
things like end to end tests and smoke tests can also be incorporated into the
pipeline prior to a push of a new Docker image to ECR.

### Rate Limiting

I skipped implementing things like rate limiting and JWT authorizing partially due
to time and also partially due to how I've typically had Lambda function set up
in the past. In particular I've worked on projects where a number of Lambda
functions operate as the backend with AWS API Gateway in front of them that handles
the rate limiting and other bells and whistles. This prevents needing to put
this logic specifically in this Lambda function and also eschews needing to replicate
the same logic if more than one Lambda function gets used as the backend.

### Final Thoughts

Swiching to using `decimal.js` in production would also be good depending on what
the guarantees of the data are. If we are returning the values with floating point
precision and the frontend handles how they are formatted, that's fine. But, if 
we need to handle conversion, then using `decimal.js` probably makes more sense.

The logging right now is done manually within each resolver, but this could easily
be abstracted out into a wrapper around a resolver that can handle the logging.
This could be even further extended to include specific types of context injection
if there needs to be handling of specific clients or environments. This might be
even more relevant if this backend needs to start handling more `Mutation` types
and not just `Query` resolver types.
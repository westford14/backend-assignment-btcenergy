import { schema } from "./schema";
import { APIGatewayProxyHandlerV2 } from "aws-lambda";
import CreateLambdaApi from "lambda-api";
import { getGraphQLParameters, processRequest } from "graphql-helix";
import type { API, HandlerFunction } from "lambda-api";
import type { GraphQLSchema } from "graphql";
import { buildContext } from "./lib/context";

export function APIGatewayLambda() {
  const isTest = process.env.NODE_ENV === "test";
  const isOffline = process.env.IS_OFFLINE === "true";

  return CreateLambdaApi({
    version: "v2",
    logger: isTest
      ? false
      : {
          level: isOffline ? "debug" : "info",
        },
  });
}

export const graphqlApi = /*#__PURE__*/ <TContext>(
  schema: GraphQLSchema,
  _contextFactory?: () => Promise<TContext> | TContext, // eslint-disable-line @typescript-eslint/no-unused-vars
): HandlerFunction => {
  return async function graphqlHandler(req, res) {
    const start = Date.now();

    const request = {
      body: req.body,
      headers: req.headers,
      method: req.method,
      query: req.query,
    };

    const { query, variables, operationName } = getGraphQLParameters(request);
    const context = buildContext();
    const duration = Date.now() - start;

    const result = await processRequest({
      schema,
      query,
      variables,
      operationName,
      request,
      contextFactory: () => context,
    });

    let operation = "unknown";

    if (result.type === "RESPONSE") {
      result.headers.forEach(({ name, value }) => {
        res.header(name, value);
      });
      res.status(result.status);
      res.json(result.payload);
      const singleResult = (
        result.payload as { singleResult?: { data?: Record<string, unknown> } }
      )?.singleResult;

      if (singleResult?.data) {
        operation = Object.keys(singleResult.data)[0];
      }
      context.logger.debug(
        {
          duration: duration,
          operation,
        },
        "Request completed",
      );
    } else {
      res.error(`Unhandled: ${result.type}`);
      context.logger.error(
        {
          duration: duration,
          operation: result.operation,
        },
        "Request failed",
      );
    }
  };
};

export function mkAPIGatewayHandler(api: API): APIGatewayProxyHandlerV2 {
  return async function apiGatewayHandler(event, ctx) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return api.run(event as any, ctx);
  };
}

const api = APIGatewayLambda();

api.any(graphqlApi(schema));

export const handler: APIGatewayProxyHandlerV2 = mkAPIGatewayHandler(api);

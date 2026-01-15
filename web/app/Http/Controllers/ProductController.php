<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Shopify\Clients\Graphql;

class ProductController extends Controller
{
    /**
     * Get a list of products using GraphQL
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function index(Request $request): JsonResponse
    {
        $session = $request->get("shopifySession");
        $client = new Graphql($session->getShop(), $session->getAccessToken());

        $cursor = $request->query('cursor');
        $limit = (int) $request->query('limit', 10); // fallback -> default
        $isBackward = $request->query('direction') === 'backward';

        $queryString = '
            query getProducts($first: Int, $last: Int, $after: String, $before: String) {
                products(first: $first, last: $last, after: $after, before: $before) {
                    edges {
                        node {
                            id
                            title
                            variants(first: 1) {
                                edges {
                                    node {
                                        price
                                    }
                                }
                            }
                        }
                    }
                    pageInfo {
                        hasNextPage
                        hasPreviousPage
                        startCursor
                        endCursor
                    }
                }
            }
        ';
        $result = $client->query([
            "query" => $queryString,
            "variables" => [
                "after" => (!$isBackward && $cursor) ? $cursor : null,
                "before" => ($isBackward && $cursor) ? $cursor : null,
                "first" => !$isBackward ? $limit : null,
                "last" => $isBackward ? $limit : null,
                "limit" => $limit,
            ],
        ]);

        $body = $result->getDecodedBody();
        $productsData = $body['data']['products'];
        $edges = $productsData['edges'];
        $pageInfo = $productsData['pageInfo'];

        $product_titles = array_map(function ($edge) {
            $node = $edge['node'];
            $price = $node['variants']['edges'][0]['node']['price'] ?? 'N/A';
            return [
                'id' => $node['id'],
                'title' => $node['title'],
                'price' => $price,
            ];
        }, $edges);

        return response()->json([
            "products" => $product_titles,
            "nextPage" => $pageInfo["hasNextPage"],
            "cursor" => $pageInfo["endCursor"] ?? null,
            "hasPreviousPage" => $pageInfo["hasPreviousPage"],
            "startCursor" => $pageInfo["startCursor"]
        ]);
    }

    public function delete(Request $request): JsonResponse
    {
        $session = $request->get("shopifySession");
        $client = new Graphql($session->getShop(), $session->getAccessToken());

        $productId = $request->input('id');
        $queryString = '
             mutation productDelete($input: ProductDeleteInput!) {
                 productDelete(input: $input) {
                    deletedProductId
                    userErrors {
                        field
                        message
                    }
                }
            }
        ';
        $result = $client->query([
            "query" => $queryString,
            "variables" => [
                "input" => [
                    "id" => $productId
                ]
            ],
        ]);

        $body = $result->getDecodedBody();
        if (!empty($body['data']['productDelete']['userErrors'])) {
            return response()->json([
                "success" => false,
                "error" => $body['data']['productDelete']['userErrors'][0]['message']
            ], 422);
        }

        return response()->json(["success" => true]);
    }

    public function bulkDelete(Request $request): JsonResponse {
        $session = $request->get("shopifySession");
        $client = new Graphql($session->getShop(), $session->getAccessToken());
        $productIds = $request->input('ids', []);

        if (empty($productIds)) {
            return response()->json(['message' => 'No IDs provided'], 400);
        }
        $mutationFields = "";
        $variables = [];

        foreach ($productIds as $index => $id) {
            $alias = "delete" . $index;
            $varName = "id" . $index;

            // Add a line for each product to the mutation body
            $mutationFields .= "  {$alias}: productDelete(input: {id: \${$varName}}) { deletedProductId userErrors { message } }\n";

            // Map the ID to the specific variable
            $variables[$varName] = $id;
        }
    }
}

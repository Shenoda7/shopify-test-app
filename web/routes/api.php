<?php

use App\Http\Controllers\ProductController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Shopify\Clients\Rest;
use Shopify\Clients\Graphql;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| is assigned the "api" middleware group. Enjoy building your API!
|
*/

Route::get('/', function () {
    return "Hello API";
});

Route::get('/list', [ProductController::class, 'index'])->middleware('shopify.auth');
Route::delete('/delete', [ProductController::class, 'delete'])->middleware('shopify.auth');
Route::delete('/bulk-delete', [ProductController::class, 'bulkDelete'])->middleware('shopify.auth');


//////////////////////////////////////////////////////////////////
////    USING REST API ////
//////////////////////////////////////////////////////////////////
//Route::get('/list', function (Request $request) {
//    $session = $request->get("shopifySession");
//    $client = new Rest($session->getShop(), $session->getAccessToken());
//
//    $result = $client->get('products', [], ['limit' => 30, 'fields' => 'title']);
//    $body = $result->getDecodedBody();
//    $products = $body['products'] ?? null;
//
//    $product_names = array_map(function ($product) {
//        return [
//            'title' => $product['title'],
//        ];
//    }, $products);
//
//    return response()->json($product_names);
//})->middleware('shopify.auth');
